/** Panneau de configuration : ses icônes, et les catégories de Windows XP qui les rangent. */
import i18n from 'i18next';
import { useAppsStore } from '@/common/stores/appsStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import type { AddRemoveLaunchArgs } from '@/apps/AddRemovePrograms/main';
import type { DisplayLaunchArgs } from '@/apps/DisplayProperties/main';

import AddRemoveIcon from '@/assets/windows-icons/appwiz.cpl_14_1503.png';
import DisplayIcon from '@/assets/windows-icons/desk.cpl_14_40-6.png';
import SystemIcon from '@/assets/windows-icons/mycomputer-48.png';
import UsersIcon from '@/assets/windows-icons/nusrmgr.cpl_14_200-6.png';
import InternetIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32528-6.png';
import AccessibilityIcon from '@/assets/icons/accessibility.svg';
import ClockIcon from '@/assets/icons/clock.svg';
import FolderOptionsIcon from '@/assets/icons/folder-options.svg';
import NetworkIcon from '@/assets/icons/network.svg';
import PerformanceIcon from '@/assets/icons/performance.svg';
import PrinterIcon from '@/assets/icons/printer.svg';
import RegionIcon from '@/assets/icons/region.svg';
import SecurityIcon from '@/assets/icons/security.svg';
import SoundIcon from '@/assets/program-icons/WMM2RES.dll_14_411.png';
import TaskbarIcon from '@/assets/icons/taskbar.svg';

/** Ce que lance une icône ; `folderOptions` s'ouvre dans la fenêtre de l'Explorateur. */
export type AppletAction = 'folderOptions' | (() => void);

export interface Applet {
  id: string;
  icon: string;
  action: AppletAction;
}

const launch = (appId: string, args?: unknown) => () => void useAppsStore.getState().launchApp(appId, args);

/** Icônes de l'affichage classique ; leur nom et leur description sont dans `applet.<id>`. */
export const APPLETS: Applet[] = [
  { id: 'display', icon: DisplayIcon, action: launch('desk.cpl') },
  { id: 'addRemove', icon: AddRemoveIcon, action: launch('appwiz.cpl') },
  { id: 'taskbar', icon: TaskbarIcon, action: () => useOverlaysStore.getState().setShowsTaskbarProperties(true) },
  { id: 'users', icon: UsersIcon, action: launch('nusrmgr.cpl') },
  { id: 'dateTime', icon: ClockIcon, action: launch('timedate.cpl') },
  { id: 'folderOptions', icon: FolderOptionsIcon, action: 'folderOptions' },
  { id: 'regional', icon: RegionIcon, action: launch('intl.cpl') },
  { id: 'internet', icon: InternetIcon, action: launch('inetcpl.cpl') },
  { id: 'sounds', icon: SoundIcon, action: launch('mmsys.cpl') },
  { id: 'system', icon: SystemIcon, action: launch('sysdm.cpl') },
];

export const appletName = (id: string): string => i18n.t(`Explorer:applet.${id}.name`);

/** « Choisissez une tâche » : raccourci vers une partie précise d'une icône. */
export interface CategoryTask {
  id: string;
  action: AppletAction;
}

export interface Category {
  id: string;
  icon: string;
  /** Une seule icône : la catégorie l'ouvre directement. */
  opens?: AppletAction;
  tasks?: CategoryTask[];
  applets?: string[];
}

const display = (tab: DisplayLaunchArgs['tab']) => launch('desk.cpl', { tab } satisfies DisplayLaunchArgs);

/** Les catégories dans l'ordre de XP, colonne par colonne. Sans tâche ni icône, une catégorie est grisée. */
export const CATEGORIES: Category[] = [
  {
    id: 'appearance',
    icon: DisplayIcon,
    tasks: [
      { id: 'theme', action: display('themes') },
      { id: 'background', action: display('desktop') },
      { id: 'screensaver', action: display('screensaver') },
      { id: 'resolution', action: display('settings') },
    ],
    applets: ['display', 'folderOptions', 'taskbar'],
  },
  { id: 'printers', icon: PrinterIcon },
  {
    id: 'network',
    icon: NetworkIcon,
    tasks: [{ id: 'homePage', action: launch('inetcpl.cpl') }],
    applets: ['internet'],
  },
  { id: 'users', icon: UsersIcon, opens: launch('nusrmgr.cpl') },
  { id: 'addRemove', icon: AddRemoveIcon, opens: launch('appwiz.cpl', { pane: 'remove' } satisfies AddRemoveLaunchArgs) },
  {
    id: 'regional',
    icon: RegionIcon,
    tasks: [
      { id: 'dateTime', action: launch('timedate.cpl') },
      { id: 'formats', action: launch('intl.cpl') },
    ],
    applets: ['dateTime', 'regional'],
  },
  {
    id: 'sounds',
    icon: SoundIcon,
    tasks: [
      { id: 'volume', action: launch('mmsys.cpl') },
      { id: 'soundScheme', action: launch('mmsys.cpl') },
    ],
    applets: ['sounds'],
  },
  { id: 'accessibility', icon: AccessibilityIcon },
  {
    id: 'performance',
    icon: PerformanceIcon,
    tasks: [{ id: 'systemInfo', action: launch('sysdm.cpl') }],
    applets: ['system'],
  },
  { id: 'security', icon: SecurityIcon },
];

export const categoryName = (id: string): string => i18n.t(`Explorer:category.${id}`);

export const isAvailable = (category: Category): boolean => Boolean(category.opens ?? category.tasks);

export const getCategory = (id: string | undefined): Category | undefined =>
  CATEGORIES.find((category) => category.id === id);

