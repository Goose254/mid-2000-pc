/** Dossiers de Windows sans fichiers : Connexions réseau, Imprimantes et télécopieurs, Polices, Favoris réseau. */
import i18n from 'i18next';
import { getAppById, getAppName } from '@/apps/registry';
import { availableFonts } from '@/common/fonts';
import { useAppsStore } from '@/common/stores/appsStore';
import { LanStatus, useNetworkStore } from '@/common/stores/networkStore';
import { addPrinter, removePrinter, togglePrinter, usePrintersStore } from '@/common/stores/printersStore';
import type { ExplorerItem } from './items';
import type { Location, SystemPlace } from './locations';
import { SPECIAL_PATHS } from './locations';

import ConnectionIcon from '@/assets/icons/lan.svg';
import ConnectionOffIcon from '@/assets/icons/lan-off.svg';
import DeleteIcon from '@/assets/program-icons/WMM2RES.dll_14_424.png';
import FirewallIcon from '@/assets/icons/security.svg';
import AdministrativeIcon from '@/assets/icons/admin-tools.svg';
import FontsIcon from '@/assets/icons/fonts.svg';
import FontFileIcon from '@/assets/icons/font-file.svg';
import NetworkIcon from '@/assets/icons/network.svg';
import PrinterIcon from '@/assets/icons/printer.svg';
import PropertiesIcon from '@/assets/icons/task-properties.svg';
import SharedFolderIcon from '@/assets/windows-icons/shell32.dll_14_267-6.png';

/** Action d'un élément : dans son menu contextuel, et dans le volet des tâches quand il est sélectionné. */
export interface ItemCommand {
  label: string;
  icon: string;
  onClick?: () => void;
}

const text = (key: string, options?: Record<string, unknown>): string => i18n.t(`Explorer:system.${key}`, options);
const launch = (appId: string, args?: unknown) => () => void useAppsStore.getState().launchApp(appId, args);

export const SYSTEM_ICONS: Record<SystemPlace, string> = {
  network: NetworkIcon,
  networkPlaces: NetworkIcon,
  printers: PrinterIcon,
  fonts: FontsIcon,
  administrative: AdministrativeIcon,
};

export const systemPlaceName = (place: SystemPlace): string => text(`${place}.name`);

/** Raccourcis des « Outils d'administration ». */
const ADMINISTRATIVE_APPS = ['compmgmt.msc', 'devmgmt.msc', 'dfrg.msc', 'eventvwr.msc', 'msinfo32.exe', 'services.msc', 'msconfig.exe'];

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
    case 'networkPlaces': {
      const location: Location = { kind: 'folder', path: SPECIAL_PATHS.sharedDocuments };
      return [makeItem('shared', text('sharedDocs'), SharedFolderIcon, { typeLabel: text('sharedType'), secondary: text('sharedType'), navigateTo: location })];
    }
  }
};

const openPlace = (place: SystemPlace) => launch('explorer.exe', { location: { kind: 'system', place } });

/** Tâches du dossier, quand rien n'y est sélectionné. */
export const systemTasks = (place: SystemPlace): ItemCommand[] => {
  switch (place) {
    case 'network':
    case 'networkPlaces':
      return [
        { label: text('newConnection'), icon: NetworkIcon },
        place === 'network'
          ? { label: text('firewall'), icon: FirewallIcon, onClick: launch('firewall.cpl') }
          : { label: text('viewConnections'), icon: NetworkIcon, onClick: openPlace('network') },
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
