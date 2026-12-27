/** Dossiers de Windows sans fichiers : Connexions réseau, Imprimantes et télécopieurs, Polices, Favoris réseau et ordinateurs du groupe de travail. */
import i18n from 'i18next';
import { getAppById, getAppName } from '@/apps/registry';
import { availableFonts } from '@/common/fonts';
import { useAppsStore } from '@/common/stores/appsStore';
import { isInstalled } from '@/common/stores/componentsStore';
import { LanStatus, useNetworkStore } from '@/common/stores/networkStore';
import { addPrinter, removePrinter, togglePrinter, usePrintersStore } from '@/common/stores/printersStore';
import { useFsStore } from '@/common/fs';
import { findShares } from '@/common/fs';
import { findHost, Host, sharesFiles, visibleHosts } from '@/common/network/hosts';
import { currentMachine } from '@/common/network/machine';
import { useComputerStore } from '@/common/stores/computerStore';
import type { ExplorerItem } from './items';
import type { Location, SystemPlace } from './locations';
import { WORKGROUP } from './locations';

import ConnectionIcon from '@/assets/icons/lan.svg';
import ConnectionOffIcon from '@/assets/icons/lan-off.svg';
import DeleteIcon from '@/assets/program-icons/WMM2RES.dll_14_424.png';
import HomeComputersIcon from '@/assets/icons/home-computers.svg';
import FirewallIcon from '@/assets/icons/firewall.svg';
import AdministrativeIcon from '@/assets/icons/admin-tools.svg';
import FontsIcon from '@/assets/icons/fonts.svg';
import FontFileIcon from '@/assets/icons/font-file.svg';
import NetworkIcon from '@/assets/icons/network.svg';
import PrinterIcon from '@/assets/icons/printer.svg';
import PropertiesIcon from '@/assets/icons/task-properties.svg';
import ComputerIcon from '@/assets/icons/my-computer.svg';
import NetworkFolderIcon from '@/assets/icons/network-folder.svg';
import NetworkDriveIcon from '@/assets/icons/network-drive.svg';
import WorkgroupIcon from '@/assets/icons/workgroup.svg';

/** Action d'un élément : dans son menu contextuel, et dans le volet des tâches quand il est sélectionné. */
export interface ItemCommand {
  label: string;
  icon: string;
  onClick?: () => void;
  /** Emplacement où la même fenêtre se rend. */
  location?: Location;
}

const text = (key: string, options?: Record<string, unknown>): string => i18n.t(`Explorer:system.${key}`, options);
const launch = (appId: string, args?: unknown) => () => void useAppsStore.getState().launchApp(appId, args);

export const SYSTEM_ICONS: Record<SystemPlace, string> = {
  network: NetworkIcon,
  networkPlaces: NetworkIcon,
  workgroup: WorkgroupIcon,
  printers: PrinterIcon,
  fonts: FontsIcon,
  administrative: AdministrativeIcon,
};

export const systemPlaceName = (place: SystemPlace): string =>
  place === 'workgroup' ? useComputerStore.getState().workgroup : text(`${place}.name`);

/** Raccourcis des « Outils d'administration ». */
const ADMINISTRATIVE_APPS = ['compmgmt.msc', 'devmgmt.msc', 'dfrg.msc', 'eventvwr.msc', 'msinfo32.exe', 'services.msc', 'msconfig.exe', 'stormgmt.msc'];

const makeItem = (key: string, label: string, icon: string, rest: Partial<ExplorerItem>): ExplorerItem => ({
  key: `system:${key}`,
  name: label,
  label,
  kind: 'applet',
  icon,
  icons: { 16: icon, 24: icon, 32: icon, 48: icon },
  typeLabel: '',
  size: 0,
  modifiedAt: 0,
  navigateTo: null,
  path: null,
  editable: false,
  ...rest,
});

/** « Réparer » : la connexion tombe, puis revient. */
const repairConnection = () => {
  const { change } = useNetworkStore.getState();
  change({ isLanEnabled: false });
  window.setTimeout(() => change({ isLanEnabled: true }), 1200);
};

const connectionItem = (status: LanStatus): ExplorerItem => {
  const isEnabled = status !== 'disabled';
  const setEnabled = (isLanEnabled: boolean) => () => useNetworkStore.getState().change({ isLanEnabled });
  return makeItem('lan', text('lan'), status === 'connected' ? ConnectionIcon : ConnectionOffIcon, {
    typeLabel: text('lanType'),
    secondary: `${text(`lanStatus.${status}`)}\nNVIDIA nForce Networking Controller`,
    comment: text(`lanStatus.${status}`),
    action: isEnabled ? launch('ncstatus.exe') : setEnabled(true),
    commands: [
      isEnabled
        ? { label: text('disable'), icon: ConnectionOffIcon, onClick: setEnabled(false) }
        : { label: text('enable'), icon: ConnectionIcon, onClick: setEnabled(true) },
      { label: text('repair'), icon: ConnectionIcon, onClick: isEnabled ? repairConnection : undefined },
      { label: text('status'), icon: NetworkIcon, onClick: isEnabled ? launch('ncstatus.exe') : undefined },
      { label: text('settings'), icon: PropertiesIcon, onClick: launch('ncstatus.exe', { showsProperties: true }) },
    ],
  });
};

const printerItems = (): ExplorerItem[] => {
  const { printers, defaultId } = usePrintersStore.getState().settings;
  return printers.map(({ id, name, model, port, isPaused }) =>
    makeItem(`printer:${id}`, name, PrinterIcon, {
      typeLabel: model,
      secondary: `0\n${text(isPaused ? 'paused' : 'ready')}`,
      comment: `${text('printerStatus', { status: text(isPaused ? 'paused' : 'ready') })}${id === defaultId ? ` ${text('isDefault')}` : ''}`,
      isDefault: id === defaultId,
      action: launch('prnqueue.exe', { printerId: id }),
      commands: [
        { label: text('queue'), icon: PrinterIcon, onClick: launch('prnqueue.exe', { printerId: id }) },
        { label: text('setDefault'), icon: PrinterIcon, onClick: id === defaultId ? undefined : () => usePrintersStore.getState().change({ defaultId: id }) },
        { label: text(isPaused ? 'resume' : 'pause'), icon: PropertiesIcon, onClick: () => togglePrinter(id) },
        { label: text('duplicate'), icon: PrinterIcon, onClick: () => addPrinter({ name: `${name} (2)`, model, port }, false) },
        { label: text('deletePrinter'), icon: DeleteIcon, onClick: () => removePrinter(id) },
      ],
    })
  );
};

/** Dossiers partagés d'un ordinateur ; un nom qui finit par `$` les cache. */
export const sharesOf = (host: Host): string[] => {
  if (!sharesFiles(host)) return [];
  const { root, network } = useFsStore.getState();
  const folders = host.id === currentMachine() ? findShares(root).map(({ folder }) => folder) : network.shares;
  return folders.flatMap(({ share }) => (share && !share.name.endsWith('$') ? [share.name] : []));
};

const shareItem = (host: Host, share: string, hasHost: boolean): ExplorerItem => {
  const path = `\\\\${host.name}\\${share}`;
  const label = hasHost ? i18n.t('Explorer:network.shareOn', { share, host: host.name }) : share;
  const type = text(hasHost ? 'sharedType' : 'shareType');
  return makeItem(`share:${path}`, label, NetworkFolderIcon, {
    typeLabel: type,
    secondary: type,
    path,
    navigateTo: { kind: 'folder', path },
    commands: [{ label: i18n.t('Explorer:menu.tools.mapDrive'), icon: NetworkDriveIcon, onClick: launch('netdrive.exe', { path }) }],
  });
};

const hostItem = (host: Host): ExplorerItem =>
  makeItem(`host:${host.name}`, host.description ? `${host.description} (${host.name})` : host.name, ComputerIcon, {
    typeLabel: text('hostType'),
    secondary: host.description ? '' : undefined,
    comment: host.description,
    navigateTo: { kind: 'host', name: host.name },
  });

/** Contenu d'un ordinateur du réseau. */
export const hostItems = (name: string): ExplorerItem[] => {
  const host = findHost(name);
  return host ? sharesOf(host).map((share) => shareItem(host, share, false)) : [];
};

export const systemItems = (place: SystemPlace, lanStatus: LanStatus): ExplorerItem[] => {
  switch (place) {
    case 'network':
      return [connectionItem(lanStatus)];
    case 'printers':
      return printerItems();
    case 'fonts':
      return availableFonts().map((family) =>
        makeItem(`font:${family}`, `${family} (TrueType)`, FontFileIcon, { typeLabel: text('fontType'), action: launch('fontview.exe', { family }) })
      );
    case 'administrative':
      return ADMINISTRATIVE_APPS.map(getAppById)
        .filter((app) => app !== undefined)
        .map((app) => makeItem(`tool:${app.id}`, getAppName(app), app.icons.large, { typeLabel: text('shortcutType'), secondary: text('shortcutType'), action: launch(app.id) }));
    case 'networkPlaces':
      return visibleHosts().flatMap((host) => sharesOf(host).map((share) => shareItem(host, share, true)));
    case 'workgroup':
      return visibleHosts().map(hostItem);
  }
};

const openPlace = (place: SystemPlace) => launch('explorer.exe', { location: { kind: 'system', place } });

/** Tâches du dossier, quand rien n'y est sélectionné. */
export const systemTasks = (place: SystemPlace): ItemCommand[] => {
  switch (place) {
    case 'network':
      return [
        { label: text('newConnection'), icon: NetworkIcon },
        { label: text('firewall'), icon: FirewallIcon, onClick: launch('firewall.cpl') },
      ];
    case 'networkPlaces':
    case 'workgroup':
      return [
        { label: text('addPlace'), icon: NetworkFolderIcon },
        { label: text('viewConnections'), icon: ConnectionIcon, onClick: openPlace('network') },
        ...(place === 'networkPlaces' ? [{ label: text('viewWorkgroup'), icon: WorkgroupIcon, location: WORKGROUP }] : []),
        ...(isInstalled('homepcs.exe') ? [{ label: text('openComputer'), icon: HomeComputersIcon, onClick: launch('homepcs.exe') }] : []),
      ];
    case 'printers':
      return [
        { label: text('addPrinter'), icon: PrinterIcon, onClick: launch('prnwiz.exe') },
        { label: text('setupFax'), icon: PrinterIcon },
      ];
    case 'fonts':
    case 'administrative':
      return [];
  }
};
