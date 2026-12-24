/** Installer un pilote, revenir au précédent, et ce que Windows en vérifie quand il démarre. */
import { childPath, DriveLetter, useFsStore } from '../fs';
import type { FsFolderNode } from '../fs';
import { useNetworkCardStore } from '../stores/networkStore';
import { Device, DEVICES, driverOf, InstalledDriver, isDeviceWorking, useDevicesStore, useDeviceStatusStore } from '../stores/devicesStore';
import { logEvent } from '../stores/eventLogStore';
import { useSystemStore } from '../stores/systemStore';
import { tried } from '../tips/triedStore';
import { compareDrivers, fits, Inf, parseInf, signatureOf } from './inf';
import { isFaulty } from './packages';

const SYSTEM32 = 'C:\\WINDOWS\\system32';
const BACKUPS = `${SYSTEM32}\\ReinstallBackups`;

/** Chemin complet d'un fichier de pilote : dans `drivers`, ou au-dessus quand il commence par `..\`. */
export const driverPath = (file: string): string => `${SYSTEM32}\\${file.startsWith('..\\') ? file.slice(3) : `drivers\\${file}`}`;

/** Un pilote trouvé sur un disque. */
export interface DriverSource {
  folder: string;
  /** Chemin de son `.inf`. */
  path: string;
  /** Nom du produit que le `.inf` annonce. */
  name: string;
  inf: Inf;
  isSigned: boolean;
}

/** Pilotes d'un dossier et de ses sous-dossiers qui vont à ce matériel. */
export const findDrivers = (folder: string, device: Device): DriverSource[] => {
  const fs = useFsStore.getState();
  const search = (node: FsFolderNode, path: string): DriverSource[] =>
    node.children.flatMap((child): DriverSource[] => {
      const childAt = childPath(path, child.name);
      if (child.type === 'folder') return search(child, childAt);
      const inf = /\.inf$/i.test(child.name) ? parseInf(child.content) : null;
      if (!inf || !fits(inf, device.hardwareId)) return [];
      const catalog = inf.catalog && childPath(path, inf.catalog);
      const isSigned = Boolean(catalog && fs.exists(catalog) && fs.readFile(catalog) === signatureOf(child.content));
      return [{ folder: path, path: childAt, name: inf.models[0].name, inf, isSigned }];
    });
  const node = fs.node(folder);
  return node?.type === 'folder' ? search(node, folder) : [];
};

/** Le meilleur : un pilote signé passe avant un autre, puis le plus récent. */
export const bestDriver = (sources: DriverSource[]): DriverSource | undefined =>
  [...sources].sort((a, b) => Number(b.isSigned) - Number(a.isSigned) || compareDrivers(b.inf, a.inf))[0];

/** Vaut-il mieux que celui qui est installé ? */
export const isBetter = (source: DriverSource, device: Device): boolean => {
  const current = driverOf(device);
  return !current || compareDrivers(source.inf, current) > 0;
};

const copyInto = (from: string, folder: string): void => {
  const fs = useFsStore.getState();
  if (fs.exists(from)) fs.copy(from, folder, undefined, true);
};

const backupOf = (device: Device): string => `${BACKUPS}\\${String(DEVICES.findIndex(({ id }) => id === device.id)).padStart(4, '0')}\\DriverFiles`;
const nameIn = (file: string): string => file.replace('..\\', '');
/** Fichiers du pilote, même pour un matériel que Windows ne reconnaît plus. */
const filesOf = (device: Device): string[] => DEVICES.find(({ id }) => id === device.id)!.files;

/** Seule la carte graphique ne change de pilote qu'au redémarrage. */
const afterChange = (id: string): void => {
  useDeviceStatusStore.setState(({ failed, needsRestart }) => ({
    failed: failed.filter((other) => other !== id),
    needsRestart: id === 'gpu' ? [...needsRestart.filter((other) => other !== id), id] : needsRestart,
  }));
};

const record = (id: string, driver: InstalledDriver | null, previous?: InstalledDriver | null): void => {
  const { settings, change } = useDevicesStore.getState();
  const others = { ...settings.previous };
  delete others[id];
  change({
    drivers: { ...settings.drivers, [id]: driver },
    previous: !previous ? others : { ...others, [id]: previous },
    untested: [...settings.untested.filter((other) => other !== id), id],
  });
  afterChange(id);
};

/** Copie les fichiers d'un pilote ; l'ancien est mis de côté. Rend vrai s'il faut redémarrer. */
export const installDriver = (device: Device, source: DriverSource): boolean => {
  const fs = useFsStore.getState();
  const current = driverOf(device);
  const backup = backupOf(device);
  if (current) {
    if (fs.exists(backup)) fs.deletePermanently(backup);
    fs.mkdir(backup, { recursive: true });
    filesOf(device).forEach((file) => copyInto(driverPath(file), backup));
  }
  source.inf.files.forEach((file) => copyInto(childPath(source.folder, nameIn(file)), driverPath(file).replace(/\\[^\\]+$/, '')));

  const { provider, date, version } = source.inf;
  record(device.id, { provider, date, version, isSigned: source.isSigned }, current);
  logEvent('system', 'info', 'PlugPlayManager', 271, 'driverInstalled', { device: device.name, version });
  if (version === '8.1.9.8') tried('pilote-ecrans-larges');
  return device.id === 'gpu';
};

/** Y a-t-il un pilote précédent à remettre ? */
export const canRollBack = (device: Device): boolean => device.id in useDevicesStore.getState().settings.previous && useFsStore.getState().exists(backupOf(device));

export const rollBackDriver = (device: Device): boolean => {
  if (!canRollBack(device)) return false;
  const driver = useDevicesStore.getState().settings.previous[device.id];
  const backup = backupOf(device);
  filesOf(device).forEach((file) => copyInto(childPath(backup, nameIn(file)), driverPath(file).replace(/\\[^\\]+$/, '')));
  useFsStore.getState().deletePermanently(backup);
  record(device.id, driver);
  tried('pilote-revenir-en-arriere');
  logEvent('system', 'info', 'PlugPlayManager', 271, 'driverInstalled', { device: device.name, version: driver.version });
  return device.id === 'gpu';
};

/** Supprime un pilote et ses fichiers : le matériel reste, inconnu. */
export const uninstallDriver = (device: Device): boolean => {
  const fs = useFsStore.getState();
  filesOf(device).map(driverPath).filter(fs.exists).forEach((path) => fs.deletePermanently(path));
  record(device.id, null);
  if (device.id === 'gpu') tried('sans-pilote-graphique');
  if (device.id === 'nic') tried('desinstaller-carte-reseau');
  return device.id === 'gpu';
};

/** Lecteurs dont chacun dépend d'un périphérique, et de ceux auxquels il est relié. */
const DRIVE_DEVICES: [DriveLetter, string][] = [['A:', 'floppy'], ['D:', 'dvd'], ['E:', 'usb-disk']];

const syncHardware = (): void => {
  const offline = DRIVE_DEVICES.filter(([, id]) => !isDeviceWorking(id)).map(([drive]) => drive);
  const { offline: before, setOffline } = useFsStore.getState();
  if (offline.join() !== before.join()) setOffline(offline);
  const { drivers } = useDevicesStore.getState().settings;
  useNetworkCardStore.setState({ isWorking: drivers.nic !== null && !useDeviceStatusStore.getState().failed.includes('nic') });
};
useDevicesStore.subscribe(syncHardware);
useDeviceStatusStore.subscribe(syncHardware);
syncHardware();

/**
 * Windows charge les pilotes. Rend le nom de celui qui l'arrête par un écran
 * bleu, s'il y en a un ; le mode sans échec et le mode VGA s'en passent.
 */
export const loadDrivers = (flags: string[]): string | null => {
  const fs = useFsStore.getState();
  if (flags.includes('/LASTGOOD')) {
    useDevicesStore.getState().settings.untested.forEach((id) => rollBackDriver(DEVICES.find((device) => device.id === id)!));
  }
  const isSafe = flags.some((flag) => flag.startsWith('/SAFEBOOT') || flag === '/BASEVIDEO');
  const gpu = DEVICES.find(({ id }) => id === 'gpu')!;
  const miniport = driverPath(gpu.files[0]);
  const { disabled, drivers } = useDevicesStore.getState().settings;
  const { change } = useDevicesStore.getState();
  if (!isSafe && !disabled.includes('gpu') && fs.exists(miniport) && isFaulty(fs.readFile(miniport))) {
    change({ hasStopped: true });
    tried('pilote-beta-ecran-bleu');
    return gpu.files[0];
  }
  change({ hasStopped: false });
  if (flags.includes('/BASEVIDEO')) tried('f8-mode-vga');

  const failed = DEVICES.filter(({ service, files }) => service && files.some((file) => !file.startsWith('..\\') && !fs.exists(driverPath(file)))).map(({ id }) => id);
  useDeviceStatusStore.setState({
    failed,
    needsRestart: [],
    hasBasicVideo: flags.includes('/BASEVIDEO') || drivers.gpu === null || failed.includes('gpu'),
  });
  failed.forEach((id) => logEvent('system', 'error', 'Service Control Manager', 7026, 'driverFailed', { driver: DEVICES.find((device) => device.id === id)!.service! }));
  return null;
};

/** La session s'ouvre : les pilotes en place ont fait leurs preuves. */
export const confirmDrivers = (): void => {
  const { settings, change } = useDevicesStore.getState();
  if (settings.untested.length > 0 && !useSystemStore.getState().isSafeMode) change({ untested: [] });
};

/** Matériel branché, mais sans pilote : Windows propose de s'en occuper. */
export const devicesWithoutDriver = (): Device[] => {
  const { drivers, disabled } = useDevicesStore.getState().settings;
  return DEVICES.filter(({ id }) => drivers[id] === null && !disabled.includes(id));
};
