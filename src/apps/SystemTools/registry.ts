/**
 * Registre. Les réglages de la simulation y sont vivants : les lire ou les
 * modifier ici revient à passer par leur panneau. Le reste est décoratif, et
 * les clés que crée l'utilisateur sont conservées à part.
 */
import { HOME_URL } from '@/apps/InternetExplorer/address';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { useSoundStore } from '@/common/sound/soundStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { useInputStore } from '@/common/stores/inputStore';
import { useNetworkStore } from '@/common/stores/networkStore';
import { usePowerStore } from '@/common/stores/powerStore';
import { useSecurityStore } from '@/common/stores/securityStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useTaskbarSettingsStore } from '@/common/stores/taskbarSettingsStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { tried } from '@/common/tips/triedStore';
import { formatRegFile, parseRegFile } from './regFile';

export type ValueType = 'REG_SZ' | 'REG_BINARY' | 'REG_DWORD' | 'REG_MULTI_SZ' | 'REG_EXPAND_SZ';

export interface RegistryValue {
  /** Chemin de la clé, depuis la ruche. */
  path: string;
  /** Vide pour la valeur « (par défaut) ». */
  name: string;
  type: ValueType;
  /** Nombre d'un DWORD, octets « 01 ff » d'une valeur binaire, une ligne par chaîne multiple. */
  data: string | number;
}

interface LiveValue extends Omit<RegistryValue, 'data'> {
  read: () => string | number;
  /** Refuse (`false`) une donnée hors limites. */
  write: (data: string | number) => boolean | void;
}

export const HIVES = ['HKEY_CLASSES_ROOT', 'HKEY_CURRENT_USER', 'HKEY_LOCAL_MACHINE', 'HKEY_USERS', 'HKEY_CURRENT_CONFIG'];

const HKCU = 'HKEY_CURRENT_USER';
const HKLM = 'HKEY_LOCAL_MACHINE';
const EXPLORER = `${HKCU}\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced`;
const FIREWALL = `${HKLM}\\SYSTEM\\CurrentControlSet\\Services\\SharedAccess\\Parameters\\FirewallPolicy\\StandardProfile`;
const NT = `${HKLM}\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion`;

const text = (path: string, name: string, read: () => string, write: (data: string) => boolean | void): LiveValue => ({
  path,
  name,
  type: 'REG_SZ',
  read,
  write: (data) => write(String(data)),
});

/** Nombre borné, écrit en texte comme dans le Panneau de configuration de Windows. */
const number = (path: string, name: string, [min, max]: [number, number], read: () => number, write: (data: number) => void): LiveValue =>
  text(path, name, () => String(read()), (data) => {
    const value = Number(data);
    if (!Number.isInteger(value) || value < min || value > max) return false;
    write(value);
  });

const flag = (path: string, name: string, read: () => boolean, write: (isOn: boolean) => void): LiveValue => ({
  path,
  name,
  type: 'REG_DWORD',
  read: () => Number(read()),
  write: (data) => write(Number(data) !== 0),
});

const input = () => useInputStore.getState();
const folders = () => useFolderOptionsStore.getState();
const taskbar = () => useTaskbarSettingsStore.getState();
const display = () => useDisplayStore.getState();

const LIVE: LiveValue[] = [
  number(`${HKCU}\\Control Panel\\Mouse`, 'DoubleClickSpeed', [200, 900], () => input().settings.doubleClickMs, (doubleClickMs) => input().change({ doubleClickMs })),
  number(`${HKCU}\\Control Panel\\Mouse`, 'MouseTrails', [0, 12], () => input().settings.pointerTrails, (pointerTrails) => input().change({ pointerTrails })),
  number(`${HKCU}\\Control Panel\\Desktop`, 'WheelScrollLines', [1, 20], () => input().settings.wheelLines, (wheelLines) => input().change({ wheelLines })),
  number(`${HKCU}\\Control Panel\\Desktop`, 'ScreenSaveTimeOut', [1, 999], () => display().settings.screensaverDelay, (screensaverDelay) => display().change({ screensaverDelay })),
  text(`${HKCU}\\Control Panel\\Desktop`, 'Wallpaper', () => display().settings.wallpaper ?? '', (wallpaper) => display().change({ wallpaper: wallpaper || null })),
  text(`${HKCU}\\Control Panel\\Colors`, 'Background', () => display().settings.color, (color) => {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return false;
    display().change({ color });
  }),
  flag(`${HKCU}\\Control Panel\\Accessibility\\HighContrast`, 'On', () => input().settings.highContrast, (highContrast) => input().change({ highContrast })),
  flag(`${HKCU}\\Control Panel\\Accessibility\\StickyKeys`, 'On', () => input().settings.stickyKeys, (stickyKeys) => input().change({ stickyKeys })),
  flag(`${HKCU}\\Control Panel\\Sound`, 'Beep', () => !useSoundStore.getState().settings.isMuted, (isOn) => useSoundStore.getState().change({ isMuted: !isOn })),
  text(`${HKCU}\\Software\\Microsoft\\Internet Explorer\\Main`, 'Start Page', () => useWebStore.getState().homePage, (page) => useWebStore.getState().setHomePage(page || HOME_URL)),
  flag(EXPLORER, 'Hidden', () => folders().options.showHidden, (showHidden) => folders().setOptions({ ...folders().options, showHidden })),
  flag(EXPLORER, 'HideFileExt', () => folders().options.hideExtensions, (hideExtensions) => folders().setOptions({ ...folders().options, hideExtensions })),
  flag(EXPLORER, 'WebView', () => folders().options.commonTasks, (commonTasks) => folders().setOptions({ ...folders().options, commonTasks })),
  flag(EXPLORER, 'TaskbarGlomming', () => taskbar().settings.groupSimilar, (groupSimilar) => taskbar().change({ groupSimilar })),
  flag(EXPLORER, 'TaskbarSizeMove', () => !taskbar().settings.locked, (isOn) => taskbar().change({ locked: !isOn })),
  text(`${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\ComputerName\\ComputerName`, 'ComputerName', () => useComputerStore.getState().name, (name) => {
    if (!/^[A-Z0-9-]{1,15}$/.test(name)) return false;
    useComputerStore.getState().change({ name });
  }),
  flag(`${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Power`, 'HibernateEnabled', () => usePowerStore.getState().settings.hibernation, (hibernation) => usePowerStore.getState().change({ hibernation })),
  flag(`${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Network\\Connection`, 'ShowIcon', () => useNetworkStore.getState().settings.showTrayIcon, (showTrayIcon) => useNetworkStore.getState().change({ showTrayIcon })),
  flag(FIREWALL, 'EnableFirewall', () => useSecurityStore.getState().settings.isFirewallOn, (isFirewallOn) => useSecurityStore.getState().change({ isFirewallOn })),
  flag(FIREWALL, 'DoNotAllowExceptions', () => useSecurityStore.getState().settings.blocksAll, (blocksAll) => useSecurityStore.getState().change({ blocksAll })),
];

const FIXED: RegistryValue[] = [
  ...Object.entries({ '.bmp': 'Paint.Picture', '.doc': 'Wordpad.Document.1', '.mp3': 'mp3file', '.rtf': 'rtffile', '.txt': 'txtfile', '.wav': 'soundrec' }).map(
    ([extension, data]): RegistryValue => ({ path: `HKEY_CLASSES_ROOT\\${extension}`, name: '', type: 'REG_SZ', data })
  ),
  { path: NT, name: 'ProductName', type: 'REG_SZ', data: 'Microsoft Windows XP' },
  { path: NT, name: 'CurrentVersion', type: 'REG_SZ', data: '5.1' },
  { path: NT, name: 'CurrentBuildNumber', type: 'REG_SZ', data: '2600' },
  { path: NT, name: 'CSDVersion', type: 'REG_SZ', data: 'Service Pack 3' },
  { path: NT, name: 'ProductId', type: 'REG_SZ', data: '55274-640-1011873-23081' },
  { path: NT, name: 'PathName', type: 'REG_SZ', data: 'C:\\WINDOWS' },
  { path: NT, name: 'DigitalProductId', type: 'REG_BINARY', data: 'a4 00 00 00 03 00 00 00 35 35 32 37 34 2d 36 34 30 2d 31 30 31 31 38 37 33 2d 32 33 30 38 31 00' },
  { path: NT, name: 'InstallDate', type: 'REG_DWORD', data: 0x43b7c1f0 },
  { path: `${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment`, name: 'ComSpec', type: 'REG_EXPAND_SZ', data: '%SystemRoot%\\system32\\cmd.exe' },
  { path: `${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment`, name: 'Path', type: 'REG_EXPAND_SZ', data: '%SystemRoot%\\system32;%SystemRoot%;%SystemRoot%\\System32\\Wbem' },
  { path: `${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment`, name: 'TEMP', type: 'REG_EXPAND_SZ', data: '%SystemRoot%\\TEMP' },
  { path: `${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Session Manager`, name: 'BootExecute', type: 'REG_MULTI_SZ', data: 'autocheck autochk *' },
  { path: `${HKLM}\\SYSTEM\\CurrentControlSet\\Services\\Spooler`, name: 'ImagePath', type: 'REG_EXPAND_SZ', data: '%SystemRoot%\\system32\\spoolsv.exe' },
  { path: `${HKLM}\\SYSTEM\\CurrentControlSet\\Services\\Spooler`, name: 'DependOnService', type: 'REG_MULTI_SZ', data: 'RPCSS' },
  { path: `${HKLM}\\SYSTEM\\CurrentControlSet\\Services\\Spooler`, name: 'Start', type: 'REG_DWORD', data: 2 },
  { path: `${HKCU}\\Control Panel\\Desktop`, name: 'UserPreferencesMask', type: 'REG_BINARY', data: '9e 3e 07 80' },
  { path: `${NT}\\Winlogon`, name: 'Shell', type: 'REG_SZ', data: 'Explorer.exe' },
  { path: `${NT}\\Winlogon`, name: 'Userinit', type: 'REG_SZ', data: 'C:\\WINDOWS\\system32\\userinit.exe,' },
  { path: `${HKCU}\\Software\\Microsoft\\Windows\\CurrentVersion\\Run`, name: 'ctfmon.exe', type: 'REG_SZ', data: 'C:\\WINDOWS\\system32\\ctfmon.exe' },
  { path: `${HKLM}\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run`, name: 'NvCplDaemon', type: 'REG_SZ', data: 'RUNDLL32.EXE C:\\WINDOWS\\system32\\NvCpl.dll,NvStartup' },
  { path: `${HKLM}\\HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0`, name: 'ProcessorNameString', type: 'REG_SZ', data: 'AMD Athlon(tm) 64 Processor 4000+' },
  { path: `${HKLM}\\HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0`, name: '~MHz', type: 'REG_DWORD', data: 2400 },
  { path: 'HKEY_USERS\\.DEFAULT\\Control Panel\\Desktop', name: 'Wallpaper', type: 'REG_SZ', data: '' },
  { path: 'HKEY_CURRENT_CONFIG\\Software\\Fonts', name: 'LogPixels', type: 'REG_DWORD', data: 96 },
];

/** Clés et valeurs ajoutées par l'utilisateur. */
export const useCustomRegistry = createSettingsStore<{ keys: string[]; values: RegistryValue[] }>('mid-2000-pc-registry-v1', { keys: [], values: [] });

const custom = () => useCustomRegistry.getState();
const isSame = (a: Pick<RegistryValue, 'path' | 'name'>, b: Pick<RegistryValue, 'path' | 'name'>) =>
  a.path.toLowerCase() === b.path.toLowerCase() && a.name.toLowerCase() === b.name.toLowerCase();
const isUnder = (path: string, key: string) => `${path}\\`.toLowerCase().startsWith(`${key}\\`.toLowerCase());

/** Stores dont dépend l'affichage du Registre. */
export const REGISTRY_SOURCES = [
  useInputStore, useFolderOptionsStore, useTaskbarSettingsStore, useDisplayStore, useSoundStore, useWebStore,
  useComputerStore, usePowerStore, useNetworkStore, useSecurityStore, useCustomRegistry, useUsersStore,
];

export const allValues = (): RegistryValue[] => {
  const { users } = useUsersStore.getState();
  const values: RegistryValue[] = [
    ...LIVE.map(({ path, name, type, read }) => ({ path, name, type, data: read() })),
    ...FIXED,
    { path: NT, name: 'RegisteredOwner', type: 'REG_SZ', data: users[0]?.name ?? '' },
  ];
  const added = custom().settings.values;
  return [...values.filter((value) => !added.some((other) => isSame(value, other))), ...added];
};

export const valuesOf = (path: string): RegistryValue[] => {
  const values = allValues().filter((value) => value.path === path);
  const byName = values.filter(({ name }) => name !== '').sort((a, b) => a.name.localeCompare(b.name));
  return [values.find(({ name }) => name === '') ?? { path, name: '', type: 'REG_SZ', data: '' }, ...byName];
};

export const childKeys = (path: string): string[] => {
  const paths = [...HIVES, ...custom().settings.keys, ...allValues().map((value) => value.path)];
  const names = paths.filter((other) => other !== path && isUnder(other, path)).map((other) => other.slice(path.length + 1).split('\\')[0]);
  return [...new Set(names)].sort((a, b) => a.localeCompare(b)).map((name) => `${path}\\${name}`);
};

/** Modifie une valeur ; `false` si sa donnée est refusée. */
export const writeValue = (value: RegistryValue): boolean => {
  const live = LIVE.find((other) => isSame(other, value));
  if (live?.name === 'MouseTrails' && Number(value.data) > 0) tried('registre-trainees-souris');
  if (live) return live.write(value.data) !== false;
  const values = custom().settings.values.filter((other) => !isSame(other, value));
  custom().change({ values: [...values, value] });
  return true;
};

export const isCustomValue = (value: RegistryValue): boolean => custom().settings.values.some((other) => isSame(other, value));
export const deleteValue = (value: RegistryValue): void =>
  custom().change({ values: custom().settings.values.filter((other) => !isSame(other, value)) });

/** Premier nom libre : « Nouvelle clé n° 1 », « Nouvelle clé n° 2 »... */
export const freeName = (taken: string[], candidate: (attempt: number) => string): string => {
  let attempt = 1;
  while (taken.some((name) => name.toLowerCase() === candidate(attempt).toLowerCase())) attempt += 1;
  return candidate(attempt);
};

export const parentKey = (path: string): string => path.slice(0, path.lastIndexOf('\\'));

export const addKey = (path: string): void => custom().change({ keys: [...custom().settings.keys, path] });

/** Clé faite seulement d'ajouts de l'utilisateur : elle peut être supprimée ou renommée. */
export const isCustomKey = (path: string): boolean =>
  !HIVES.includes(path) && ![...LIVE, ...FIXED].some((value) => isUnder(value.path, path)) && path !== NT;

export const deleteKey = (path: string): void => {
  const { keys, values } = custom().settings;
  custom().change({ keys: keys.filter((key) => !isUnder(key, path)), values: values.filter((value) => !isUnder(value.path, path)) });
};

export const renameKey = (path: string, name: string): string => {
  const next = `${path.slice(0, path.lastIndexOf('\\'))}\\${name}`;
  const move = (other: string) => (isUnder(other, path) ? next + other.slice(path.length) : other);
  const { keys, values } = custom().settings;
  custom().change({ keys: keys.map(move), values: values.map((value) => ({ ...value, path: move(value.path) })) });
  return next;
};

export const formatData = ({ type, data }: Pick<RegistryValue, 'type' | 'data'>): string => {
  if (type === 'REG_DWORD') return `0x${Number(data).toString(16).padStart(8, '0')} (${data})`;
  return type === 'REG_MULTI_SZ' ? String(data).split('\n').join(' ') : String(data);
};

const subtree = (path: string): string[] => [path, ...childKeys(path).flatMap(subtree)];

/** Fichier `.reg` d'une clé et de ses sous-clés, ou de tout le Registre. */
export const exportKey = (path: string): string => {
  const keys = (path === '' ? HIVES : [path]).flatMap(subtree);
  return formatRegFile(keys, allValues());
};

/** Inscrit un fichier `.reg` dans le Registre : `invalid` si ce n'en est pas un, `partial` si Windows en refuse une partie. */
export const importKeys = (file: string): 'done' | 'partial' | 'invalid' => {
  const commands = parseRegFile(file);
  if (!commands) return 'invalid';
  const isKnown = (path: string) => HIVES.some((hive) => isUnder(path, hive));
  const run = (command: (typeof commands)[number]): boolean => {
    if (command.kind === 'value') return isKnown(command.value.path) && writeValue(command.value);
    if (!isKnown(command.path)) return false;
    if (command.kind === 'key') {
      if (!HIVES.includes(command.path) && !childKeys(parentKey(command.path)).includes(command.path)) addKey(command.path);
      return true;
    }
    if (command.kind === 'deleteKey') {
      if (!isCustomKey(command.path)) return false;
      deleteKey(command.path);
      return true;
    }
    const value = { path: command.path, name: command.name, type: 'REG_SZ', data: '' } as const;
    if (!isCustomValue(value)) return false;
    deleteValue(value);
    return true;
  };
  return commands.map(run).every(Boolean) ? 'done' : 'partial';
};

/** Favoris du menu : comme sous Windows, ce sont des valeurs du Registre. */
export const FAVORITES_KEY = `${HKCU}\\Software\\Microsoft\\Windows\\CurrentVersion\\Applets\\Regedit\\Favorites`;

export interface FindOptions {
  keys: boolean;
  values: boolean;
  data: boolean;
  /** « Mot entier seulement ». */
  whole: boolean;
}

export const FIND_ALL: FindOptions = { keys: true, values: true, data: true, whole: false };

/** Résultat suivant de « Rechercher », après la clé et la valeur courantes. */
export const findNext = (query: string, from: { path: string; name: string | null }, options: FindOptions = FIND_ALL): { path: string; name: string | null } | null => {
  const words = query.toLowerCase();
  const matches = (other: string) => (options.whole ? other.toLowerCase() === words : other.toLowerCase().includes(words));
  const visit = (path: string): { path: string; name: string | null }[] => [
    ...(options.keys && matches(path.split('\\').pop()!) ? [{ path, name: null }] : []),
    ...valuesOf(path)
      .filter((value) => (options.values && matches(value.name)) || (options.data && matches(String(value.data))))
      .map(({ name }) => ({ path, name })),
    ...childKeys(path).flatMap(visit),
  ];
  const everything = HIVES.flatMap(visit);
  const position = everything.findIndex((found) => found.path === from.path && found.name === from.name);
  if (position !== -1) return everything[position + 1] ?? null;
  // Sans résultat courant : le premier qui suit la clé choisie, dans l'ordre de l'arborescence.
  const order = (path: string): string[] => [path, ...childKeys(path).flatMap(order)];
  const keys = HIVES.flatMap(order);
  return everything.find(({ path }) => keys.indexOf(path) >= keys.indexOf(from.path)) ?? null;
};
