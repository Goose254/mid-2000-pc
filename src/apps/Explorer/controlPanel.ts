/** Panneau de configuration : ses icônes, et les catégories de Windows XP qui les rangent. */
import i18n from 'i18next';
import { useAppsStore } from '@/common/stores/appsStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import type { AddRemoveLaunchArgs } from '@/apps/AddRemovePrograms/main';
import type { DisplayLaunchArgs } from '@/apps/DisplayProperties/main';

import AddRemoveIcon from '@/assets/icons/category-add-remove.svg';
import DisplayIcon from '@/assets/windows-icons/desk.cpl_14_40-6.png';
import SystemIcon from '@/assets/windows-icons/mycomputer-48.png';
import UsersIcon from '@/assets/windows-icons/nusrmgr.cpl_14_200-6.png';
import InternetIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32528-6.png';
import AccessibilityIcon from '@/assets/icons/category-accessibility.svg';
import AppearanceIcon from '@/assets/icons/category-appearance.svg';
import HardwareIcon from '@/assets/icons/category-printers.svg';
import NetworkIcon from '@/assets/icons/category-network.svg';
import PerformanceIcon from '@/assets/icons/category-performance.svg';
import RegionalIcon from '@/assets/icons/category-regional.svg';
import SoundsIcon from '@/assets/icons/category-sounds.svg';
import ClockIcon from '@/assets/icons/clock.svg';
import FolderOptionsIcon from '@/assets/icons/folder-options.svg';
import PrinterIcon from '@/assets/icons/printer.svg';
import RegionIcon from '@/assets/icons/region.svg';
import SecurityIcon from '@/assets/icons/security.svg';
import SoundIcon from '@/assets/program-icons/WMM2RES.dll_14_411.png';
import TaskbarIcon from '@/assets/icons/taskbar.svg';
import FontsIcon from '@/assets/icons/fonts.svg';
import GamepadIcon from '@/assets/icons/gamepad.svg';
import KeyboardIcon from '@/assets/icons/keyboard.svg';
import MouseIcon from '@/assets/icons/mouse.svg';
import PowerIcon from '@/assets/icons/power.svg';
import ShieldIcon from '@/assets/icons/shield-green.svg';
import SpeechIcon from '@/assets/program-icons/sapi.cpl_14_138-6.png';
import { SYSTEM_ICONS } from './systemFolders';
import type { ExplorerLaunchArgs, SystemPlace } from './locations';

/** Ce que lance une icône ; `folderOptions` s'ouvre dans la fenêtre de l'Explorateur. */
export type AppletAction = 'folderOptions' | (() => void);

export interface Applet {
  id: string;
  icon: string;
  action: AppletAction;
}

const launch = (appId: string, args?: unknown) => () => void useAppsStore.getState().launchApp(appId, args);

const openPlace = (place: SystemPlace) => launch('explorer.exe', { location: { kind: 'system', place } } satisfies ExplorerLaunchArgs);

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
  { id: 'mouse', icon: MouseIcon, action: launch('main.cpl') },
  { id: 'keyboard', icon: KeyboardIcon, action: launch('keyboard.cpl') },
  { id: 'controllers', icon: GamepadIcon, action: launch('joy.cpl') },
  { id: 'printers', icon: PrinterIcon, action: openPlace('printers') },
  { id: 'access', icon: AccessibilityIcon, action: launch('access.cpl') },
  { id: 'power', icon: PowerIcon, action: launch('powercfg.cpl') },
  { id: 'security', icon: SecurityIcon, action: launch('wscui.cpl') },
  { id: 'firewall', icon: SecurityIcon, action: launch('firewall.cpl') },
  { id: 'updates', icon: ShieldIcon, action: launch('wuaucpl.cpl') },
  { id: 'network', icon: SYSTEM_ICONS.network, action: openPlace('network') },
  { id: 'fonts', icon: FontsIcon, action: openPlace('fonts') },
  { id: 'administrative', icon: SYSTEM_ICONS.administrative, action: openPlace('administrative') },
  { id: 'speech', icon: SpeechIcon, action: launch('sapi.cpl') },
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

/** Les catégories dans l'ordre de XP, ligne par ligne. */
export const CATEGORIES: Category[] = [
  {
    id: 'appearance',
    icon: AppearanceIcon,
    tasks: [
      { id: 'theme', action: display('themes') },
      { id: 'background', action: display('desktop') },
      { id: 'screensaver', action: display('screensaver') },
      { id: 'resolution', action: display('settings') },
    ],
    applets: ['display', 'folderOptions', 'fonts', 'taskbar'],
  },
  {
    id: 'printers',
    icon: HardwareIcon,
    tasks: [
      { id: 'viewPrinters', action: openPlace('printers') },
      { id: 'addPrinter', action: launch('prnwiz.exe') },
    ],
    applets: ['controllers', 'keyboard', 'mouse', 'printers'],
  },
  {
    id: 'network',
    icon: NetworkIcon,
    tasks: [
      { id: 'homePage', action: launch('inetcpl.cpl') },
      { id: 'connections', action: openPlace('network') },
      { id: 'firewall', action: launch('firewall.cpl') },
    ],
    applets: ['internet', 'network', 'firewall'],
  },
  { id: 'users', icon: UsersIcon, opens: launch('nusrmgr.cpl') },
  { id: 'addRemove', icon: AddRemoveIcon, opens: launch('appwiz.cpl', { pane: 'remove' } satisfies AddRemoveLaunchArgs) },
  {
    id: 'regional',
    icon: RegionalIcon,
    tasks: [
      { id: 'dateTime', action: launch('timedate.cpl') },
      { id: 'formats', action: launch('intl.cpl') },
    ],
    applets: ['dateTime', 'regional'],
  },
  {
    id: 'sounds',
    icon: SoundsIcon,
    tasks: [
      { id: 'volume', action: launch('mmsys.cpl') },
      { id: 'soundScheme', action: launch('mmsys.cpl') },
      { id: 'voice', action: launch('sapi.cpl') },
    ],
    applets: ['sounds', 'speech'],
  },
  {
    id: 'accessibility',
    icon: AccessibilityIcon,
    tasks: [
      { id: 'contrast', action: launch('access.cpl') },
      { id: 'configureAccess', action: launch('access.cpl') },
    ],
    applets: ['access'],
  },
  {
    id: 'performance',
    icon: PerformanceIcon,
    tasks: [
      { id: 'systemInfo', action: launch('sysdm.cpl') },
      { id: 'power', action: launch('powercfg.cpl') },
    ],
    applets: ['administrative', 'power', 'system'],
  },
  { id: 'security', icon: SecurityIcon, opens: launch('wscui.cpl') },
];

export const categoryName = (id: string): string => i18n.t(`Explorer:category.${id}`);

export const getCategory = (id: string | undefined): Category | undefined =>
  CATEGORIES.find((category) => category.id === id);

