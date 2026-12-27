/**
 * Registre central des applications.
 *
 * Chaque application y est décrite UNE seule fois : identifiant, nom(s)
 * d'exécutable reconnus par « Exécuter », nom affiché, icônes, taille de
 * fenêtre par défaut et emplacements où elle apparaît (bureau, menu Démarrer).
 * Le bureau, le menu Démarrer et la boîte de dialogue Exécuter lisent ce
 * registre ; aucun d'eux n'importe une application directement.
 *
 * Le code de chaque application est chargé À LA DEMANDE : `load` est un
 * `import()` dynamique, dont Vite fait un fichier séparé. Ce module-ci, lui,
 * fait partie du bundle initial : il ne doit importer statiquement que des
 * données légères (icônes, types, constantes), jamais un composant d'app.
 * Il reste ainsi testable sans DOM. Le lancement passe par
 * `useAppsStore.getState().launchApp(id, args)`.
 */
import i18n from 'i18next';
import type { AppImplementation, AppManifest } from '@/common/types/appTemplate';
import WordPadIcon from '@/assets/icons/wordpad.svg';
import CommandPromptIcon from '@/assets/icons/cmd.svg';
import InternetExplorerIcon from '@/assets/icons/internet-explorer.svg';
import MediaPlayerIcon from '@/assets/icons/media-player.svg';
import ImageFileIcon from '@/assets/icons/image-file.svg';
import SolitaireIcon from '@/assets/icons/solitaire.svg';
import FreeCellIcon from '@/assets/icons/freecell.svg';
import SpiderIcon from '@/assets/icons/spider.svg';
import HeartsIcon from '@/assets/icons/hearts.svg';
import ReversiIcon from '@/assets/icons/reversi.svg';
import CheckersIcon from '@/assets/icons/checkers.svg';
import VolumeMixerIcon from '@/assets/icons/mixer.svg';
import SoundRecorderIcon from '@/assets/icons/recorder.svg';
import OnScreenKeyboardIcon from '@/assets/icons/on-screen-keyboard.svg';
import KeyboardIcon from '@/assets/icons/keyboard.svg';
import MouseIcon from '@/assets/icons/mouse.svg';
import AccessibilityIcon from '@/assets/icons/accessibility.svg';
import NetworkDriveIcon from '@/assets/icons/network-drive.svg';
import WinChatIcon from '@/assets/icons/winchat-idle.png';
import PowerIcon from '@/assets/icons/power.svg';
import GamepadIcon from '@/assets/icons/gamepad.svg';
import SecurityIcon from '@/assets/icons/security.svg';
import LanIcon from '@/assets/icons/lan.svg';
import HomeComputersIcon from '@/assets/icons/home-computers.svg';
import PrinterIcon from '@/assets/icons/printer.svg';
import FontFileIcon from '@/assets/icons/font-file.svg';
import SpeechIcon from '@/assets/icons/speech.svg';
import AutomaticUpdatesIcon from '@/assets/icons/automatic-updates.svg';
import FirewallIcon from '@/assets/icons/firewall.svg';
import type { FontViewerLaunchArgs, NetworkStatusLaunchArgs, PrintQueueLaunchArgs } from './Panels/main';
import CharacterMapIcon from '@/assets/icons/charmap.svg';
import DefragmenterIcon from '@/assets/icons/defrag.svg';
import DiskCleanupIcon from '@/assets/icons/cleanup.svg';
import SystemInformationIcon from '@/assets/icons/system-information.svg';
import RegistryEditorIcon from '@/assets/icons/regedit.svg';
import OutlookIcon from '@/assets/icons/outlook-express.svg';
import AddressBookIcon from '@/assets/icons/address-book.svg';
import type { MailLaunchArgs } from './Mail/main';
import MessengerIcon from '@/assets/icons/messenger.svg';
import ActivationIcon from '@/assets/icons/activation.svg';
import TourIcon from '@/assets/icons/tour.svg';
import ManagementIcon from '@/assets/icons/computer-management.svg';
import StorageIcon from '@/assets/icons/disk-management.svg';
import DeviceManagerIcon from '@/assets/icons/device-manager.svg';
import DriverSetupIcon from '@/assets/panels/programs-item.png';
import EventViewerIcon from '@/assets/icons/event-viewer.png';
import ServicesIcon from '@/assets/icons/services.svg';
import MsconfigIcon from '@/assets/icons/msconfig.svg';
import MovieMakerIcon from '@/assets/icons/movie-maker.svg';
import HeavyWeatherIcon from '@/assets/icons/heavy-weather.svg';
import InternetSpadesIcon from '@/assets/icons/internet-spades.svg';
import InternetBackgammonIcon from '@/assets/icons/internet-backgammon.svg';
import SystemRestoreIcon from '@/assets/icons/system-restore.svg';
import ScheduledTasksIcon from '@/assets/icons/scheduled-tasks.svg';
import PerformanceIcon from '@/assets/icons/performance.svg';
import DxdiagIcon from '@/assets/icons/dxdiag.svg';
import MagnifierIcon from '@/assets/icons/magnifier.svg';
import RemoteDesktopIcon from '@/assets/icons/remote-desktop.svg';
import PhoneDialerIcon from '@/assets/icons/phone-dialer.svg';
import ClipbookIcon from '@/assets/icons/clipbook.png';
import PaintIcon from '@/assets/icons/paint.svg';
import FloppyIcon from '@/assets/icons/floppy-drive.svg';
import CdIcon from '@/assets/icons/cd-drive.svg';
import CdRomIcon from '@/assets/icons/cd-rom.svg';
import BurnIcon from '@/assets/icons/cd-r.svg';
import CompressedFolderIcon from '@/assets/icons/compressed-folder.svg';
import DesktopCleanupIcon from '@/assets/icons/desktop-place.svg';
import NewShortcutIcon from '@/assets/icons/program.svg';
import SafeRemovalIcon from '@/assets/icons/safe-removal.svg';
import type { UpdateDriverLaunchArgs } from './Administration/devices/launchArgs';
import type { DriverSetupLaunchArgs } from './DriverSetup/launchArgs';
import type { ExtractLaunchArgs, ShortcutLaunchArgs } from './ShellWizards/launchArgs';
import type { BurnLaunchArgs, DriveLaunchArgs } from './Drives/launchArgs';
import type { MapDriveLaunchArgs } from './NetworkDrives/launchArgs';
import type { PictureViewerLaunchArgs } from './PictureViewer/main';
import type { CommandPromptLaunchArgs } from './CommandPrompt/main';
import HelpIcon from '@/assets/icons/help.svg';
import type { HelpLaunchArgs } from './HelpCenter/openHelp';
import type { InternetExplorerLaunchArgs } from './InternetExplorer/main';
import type { MediaPlayerLaunchArgs } from './MediaPlayer/main';
import { AUDIO_EXTENSIONS, extensionOf, IMAGE_EXTENSIONS, TEXT_EXTENSIONS } from '@/common/fs';
import { COMPUTER, CONTROL_PANEL, NETWORK_PLACES, SPECIAL_PATHS, TRASH } from './Explorer/locations';
import type { ExplorerLaunchArgs } from './Explorer/locations';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import type { AddRemoveLaunchArgs } from './AddRemovePrograms/main';
import type { DisplayLaunchArgs } from './DisplayProperties/main';

import ExplorerIcon from '@/assets/icons/my-computer.svg';
import DesktopMyDocumentsIcon from '@/assets/icons/my-documents.svg';
import DesktopNetworkIcon from '@/assets/icons/network-places.svg';
import DesktopRecycleBinIcon from '@/assets/icons/recycle-bin.svg';
import StartMyDocumentsIcon from '@/assets/icons/documents-menu.svg';
import StartMyPicturesIcon from '@/assets/icons/pictures-menu.svg';
import StartMyMusicIcon from '@/assets/icons/my-music.svg';

import NotepadIcon from '@/assets/icons/notepad.svg';

import TaskManagerIcon from '@/assets/icons/task-manager.svg';

import UserAccountsIcon from '@/assets/icons/user-accounts.svg';
import StartControlPanelIcon from '@/assets/icons/control-panel.svg';

import CalculatorIcon from '@/assets/icons/calculator.svg';
import DisplayIcon from '@/assets/icons/display.svg';
import AddRemoveIcon from '@/assets/windows-icons/appwiz.cpl_14_1503.png';
import SystemIcon from '@/assets/icons/system.svg';
import ClockIcon from '@/assets/icons/clock.svg';
import SoundIcon from '@/assets/icons/sound.svg';
import RegionIcon from '@/assets/icons/region.svg';

import MinesweeperIcon from '@/assets/icons/minesweeper.svg';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Un point d'entrée vers une application (icône du bureau, entrée de menu). */
export interface AppShortcut<Args = unknown> {
  /**
   * Identifiant stable du raccourci. Sur le bureau, c'est la clé sous laquelle
   * la position de l'icône est conservée dans le `localStorage`.
   */
  id: string;
  /** Clé du libellé dans le catalogue `common` ; le nom de l'application par défaut. */
  labelKey?: string;
  /** Icône affichée ; l'icône 32×32 de l'application par défaut. */
  icon?: string;
  /** Arguments transmis à l'application au lancement. */
  args?: Args;
}

/**
 * Emplacements du menu Démarrer tenus par une application. La mise en page du
 * menu (ordre, séparateurs, entrées inertes) reste dans `StartMenu.tsx` ; le
 * registre dit quelle application occupe chaque emplacement.
 */
export type StartMenuSlot =
  | 'my-documents'
  | 'my-pictures'
  | 'my-music'
  | 'my-computer'
  | 'control-panel';

export interface StartMenuShortcut<Args = unknown> extends AppShortcut<Args> {
  id: StartMenuSlot;
}

/** Dossiers de « Tous les programmes ». */
export type ProgramFolder = 'accessories' | 'games' | AccessoryFolder;
/** Dossiers rangés dans « Accessoires ». */
export const ACCESSORY_FOLDERS = ['accessibility', 'communications', 'entertainment', 'systemTools'] as const;
export type AccessoryFolder = (typeof ACCESSORY_FOLDERS)[number];

/** Entrée du registre : la fiche d'une application et là où elle apparaît. */
export interface AppDefinition<Args = unknown> extends AppManifest {
  /**
   * Noms d'exécutable acceptés par « Exécuter », en minuscules. Le premier est
   * le nom canonique ; les suivants sont des alias.
   */
  executables: readonly [string, ...string[]];
  /** Icônes du bureau qui lancent l'application. */
  desktop?: readonly AppShortcut<Args>[];
  /** Taille en Mo, pour les applications que « Ajout/Suppression de programmes » peut retirer. */
  installedSize?: number;
  /** Extensions des fichiers que l'application ouvre (« Ouvrir avec ») ; la première venue les ouvre par défaut. */
  opens?: readonly string[];
  /** Dossier de « Tous les programmes » où l'application est rangée. */
  programFolder?: ProgramFolder;
  /** Entrées du menu Démarrer qui lancent l'application. */
  startMenu?: readonly StartMenuShortcut<Args>[];
  /**
   * Charge le code de l'application (son `main.tsx`) à la demande. Le
   * navigateur ne télécharge le fichier qu'au premier lancement ; les appels
   * suivants réutilisent le module déjà chargé.
   */
  load: () => Promise<AppImplementation<never, Args>>;
}

/** Raccourci prêt à l'emploi : libellé et icône résolus, application ciblée. */
export interface ResolvedShortcut {
  id: string;
  appId: string;
  /** Clé du libellé dans le catalogue `common`. */
  labelKey: string;
  icon: string;
  args?: unknown;
}

/** Une seule image pour toutes les tailles : elle est vectorielle, ou seule de son espèce. */
const sameIcon = (icon: string): AppManifest['icons'] => ({ large: icon, medium: icon, small: icon, xsmall: icon });

/**
 * Déclare une application en vérifiant que les arguments de ses raccourcis
 * correspondent bien à ceux que son code accepte (`Args`). Le registre, lui,
 * est une liste homogène : le type des arguments y est effacé, et
 * `launchApp` est le seul endroit où il n'est pas vérifié à la compilation.
 */
const defineApp = <Args = undefined>(definition: AppDefinition<Args>): AppDefinition =>
  definition as unknown as AppDefinition;

// ---------------------------------------------------------------------------
// Les applications
// ---------------------------------------------------------------------------

export const APP_REGISTRY: readonly AppDefinition[] = [
  defineApp<ExplorerLaunchArgs>({
    id: 'explorer.exe',
    executables: ['explorer.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.explorer',
    icons: sameIcon(ExplorerIcon),
    multiInstance: true,
    defaultWindowSize: { width: 760, height: 540 },
    desktop: [
      { id: 'my-computer', labelKey: 'places.myComputer', icon: ExplorerIcon, args: { location: COMPUTER } },
      {
        id: 'my-documents',
        labelKey: 'places.myDocuments',
        icon: DesktopMyDocumentsIcon,
        args: { location: { kind: 'folder', path: SPECIAL_PATHS.myDocuments } },
      },
      { id: 'network-places', labelKey: 'places.networkPlaces', icon: DesktopNetworkIcon, args: { location: NETWORK_PLACES } },
      { id: 'recycle-bin', labelKey: 'places.recycleBin', icon: DesktopRecycleBinIcon, args: { location: TRASH } },
    ],
    startMenu: [
      {
        id: 'my-documents',
        labelKey: 'places.myDocuments',
        icon: StartMyDocumentsIcon,
        args: { location: { kind: 'folder', path: SPECIAL_PATHS.myDocuments } },
      },
      {
        id: 'my-pictures',
        labelKey: 'places.myPictures',
        icon: StartMyPicturesIcon,
        args: { location: { kind: 'folder', path: SPECIAL_PATHS.myPictures } },
      },
      {
        id: 'my-music',
        labelKey: 'places.myMusic',
        icon: StartMyMusicIcon,
        args: { location: { kind: 'folder', path: SPECIAL_PATHS.myMusic } },
      },
      { id: 'my-computer', labelKey: 'places.myComputer', icon: ExplorerIcon, args: { location: COMPUTER } },
      { id: 'control-panel', labelKey: 'apps.controlPanel', icon: StartControlPanelIcon, args: { location: CONTROL_PANEL } },
    ],
    load: () => import('./Explorer/main').then((module) => module.ExplorerApp),
  }),
  defineApp({
    id: 'taskmgr.exe',
    executables: ['taskmgr.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.taskManager',
    icons: sameIcon(TaskManagerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 455 },
    desktop: [{ id: 'task-manager', labelKey: 'apps.taskManagerShort' }],
    load: () => import('./TaskManager/main').then((module) => module.TaskManagerApp),
  }),
  defineApp({
    id: 'nusrmgr.cpl',
    executables: ['nusrmgr.cpl'],
    nameKey: 'apps.userAccounts',
    icons: sameIcon(UserAccountsIcon),
    multiInstance: false,
    defaultWindowSize: { width: 640, height: 480 },
    load: () => import('./UserAccounts/main').then((module) => module.UserAccountsApp),
  }),
  defineApp({
    id: 'calc.exe',
    executables: ['calc.exe'],
    programFolder: 'accessories',
    installedSize: 0.11,
    nameKey: 'apps.calculator',
    icons: sameIcon(CalculatorIcon),
    multiInstance: true,
    load: () => import('./Calculator/main').then((module) => module.CalculatorApp),
  }),
  defineApp<CommandPromptLaunchArgs>({
    id: 'cmd.exe',
    executables: ['cmd.exe', 'command.com'],
    programFolder: 'accessories',
    nameKey: 'apps.commandPrompt',
    icons: sameIcon(CommandPromptIcon),
    opens: ['bat', 'cmd'],
    multiInstance: true,
    defaultWindowSize: { width: 669, height: 338 },
    load: () => import('./CommandPrompt/main').then((module) => module.CommandPromptApp),
  }),
  defineApp<InternetExplorerLaunchArgs>({
    id: 'iexplore.exe',
    executables: ['iexplore.exe'],
    nameKey: 'apps.internetExplorer',
    icons: sameIcon(InternetExplorerIcon),
    desktop: [{ id: 'internet-explorer' }],
    opens: ['htm', 'html', 'url'],
    multiInstance: true,
    defaultWindowSize: { width: 760, height: 540 },
    load: () => import('./InternetExplorer/main').then((module) => module.InternetExplorerApp),
  }),
  defineApp({
    id: 'homepcs.exe',
    executables: ['homepcs.exe'],
    nameKey: 'apps.homeComputers',
    icons: sameIcon(HomeComputersIcon),
    desktop: [{ id: 'home-computers' }],
    multiInstance: false,
    defaultWindowSize: { width: 540, height: 424 },
    load: () => import('./HomeComputers/main').then((module) => module.HomeComputersApp),
  }),
  defineApp({
    id: 'inetcpl.cpl',
    executables: ['inetcpl.cpl'],
    nameKey: 'apps.internetOptions',
    icons: sameIcon(InternetExplorerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 456, height: 430 },
    load: () => import('./InternetOptions/main').then((module) => module.InternetOptionsApp),
  }),
  defineApp<MediaPlayerLaunchArgs>({
    id: 'wmplayer.exe',
    executables: ['wmplayer.exe'],
    nameKey: 'apps.mediaPlayer',
    icons: sameIcon(MediaPlayerIcon),
    opens: AUDIO_EXTENSIONS,
    multiInstance: false,
    defaultWindowSize: { width: 670, height: 482 },
    load: () => import('./MediaPlayer/main').then((module) => module.MediaPlayerApp),
  }),
  defineApp<PictureViewerLaunchArgs>({
    id: 'shimgvw.dll',
    executables: ['shimgvw.dll'],
    nameKey: 'apps.pictureViewer',
    icons: sameIcon(ImageFileIcon),
    opens: IMAGE_EXTENSIONS,
    multiInstance: true,
    defaultWindowSize: { width: 640, height: 520 },
    load: () => import('./PictureViewer/main').then((module) => module.PictureViewerApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'mspaint.exe',
    executables: ['mspaint.exe', 'pbrush.exe'],
    programFolder: 'accessories',
    installedSize: 2.4,
    nameKey: 'apps.paint',
    icons: sameIcon(PaintIcon),
    opens: IMAGE_EXTENSIONS,
    multiInstance: true,
    defaultWindowSize: { width: 660, height: 520 },
    load: () => import('./Paint/main').then((module) => module.PaintApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'regedit.exe',
    executables: ['regedit.exe', 'regedt32.exe'],
    nameKey: 'apps.registryEditor',
    icons: sameIcon(RegistryEditorIcon),
    opens: ['reg'],
    multiInstance: false,
    defaultWindowSize: { width: 660, height: 430 },
    load: () => import('./SystemTools/main').then((module) => module.RegistryEditorApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'notepad.exe',
    executables: ['notepad.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.notepad',
    icons: sameIcon(NotepadIcon),
    opens: TEXT_EXTENSIONS,
    multiInstance: true,
    defaultWindowSize: { width: 600, height: 440 },
    load: () => import('./Notepad/main').then((module) => module.NotepadApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'wordpad.exe',
    executables: ['wordpad.exe', 'write.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.wordPad',
    icons: sameIcon(WordPadIcon),
    opens: ['rtf', 'doc', 'wri', ...TEXT_EXTENSIONS],
    multiInstance: true,
    defaultWindowSize: { width: 600, height: 460 },
    load: () => import('./WordPad/main').then((module) => module.WordPadApp),
  }),
  defineApp<HelpLaunchArgs>({
    id: 'helpctr.exe',
    executables: ['helpctr.exe'],
    nameKey: 'apps.helpCenter',
    icons: sameIcon(HelpIcon),
    multiInstance: false,
    defaultWindowSize: { width: 800, height: 570 },
    load: () => import('./HelpCenter/main').then((module) => module.HelpCenterApp),
  }),
  defineApp({
    id: 'winver.exe',
    executables: ['winver.exe'],
    nameKey: 'apps.aboutWindows',
    icons: { large: ExplorerIcon, medium: ExplorerIcon, small: ExplorerIcon, xsmall: SystemIcon },
    multiInstance: false,
    defaultWindowSize: { width: 419, height: 354 },
    load: () => import('./WinVer/main').then((module) => module.WinVerApp),
  }),
  // --- Panneau de configuration ---------------------------------------------
  defineApp<DisplayLaunchArgs>({
    id: 'desk.cpl',
    executables: ['desk.cpl'],
    nameKey: 'apps.display',
    icons: sameIcon(DisplayIcon),
    opens: ['theme', 'msstyles'],
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 455 },
    load: () => import('./DisplayProperties/main').then((module) => module.DisplayApp),
  }),
  defineApp({
    id: 'timedate.cpl',
    executables: ['timedate.cpl'],
    nameKey: 'apps.dateTime',
    icons: sameIcon(ClockIcon),
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 348 },
    load: () => import('./DateTime/main').then((module) => module.DateTimeApp),
  }),
  defineApp({
    id: 'mmsys.cpl',
    executables: ['mmsys.cpl'],
    nameKey: 'apps.sounds',
    icons: sameIcon(SoundIcon),
    multiInstance: false,
    defaultWindowSize: { width: 400, height: 420 },
    load: () => import('./Sounds/main').then((module) => module.SoundsApp),
  }),
  defineApp({
    id: 'intl.cpl',
    executables: ['intl.cpl'],
    nameKey: 'apps.regional',
    icons: sameIcon(RegionIcon),
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 485 },
    load: () => import('./Regional/main').then((module) => module.RegionalApp),
  }),
  defineApp<{ tab?: string }>({
    id: 'sysdm.cpl',
    executables: ['sysdm.cpl'],
    nameKey: 'apps.system',
    icons: { large: ExplorerIcon, medium: ExplorerIcon, small: ExplorerIcon, xsmall: SystemIcon },
    multiInstance: false,
    defaultWindowSize: { width: 457, height: 518 },
    load: () => import('./SystemProperties/main').then((module) => module.SystemPropertiesApp),
  }),
  defineApp<AddRemoveLaunchArgs>({
    id: 'appwiz.cpl',
    executables: ['appwiz.cpl'],
    nameKey: 'apps.addRemove',
    icons: sameIcon(AddRemoveIcon),
    multiInstance: false,
    defaultWindowSize: { width: 680, height: 500 },
    load: () => import('./AddRemovePrograms/main').then((module) => module.AddRemoveApp),
  }),
  defineApp({
    id: 'main.cpl',
    executables: ['main.cpl'],
    nameKey: 'apps.mouse',
    icons: sameIcon(MouseIcon),
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 455 },
    load: () => import('./Panels/main').then((module) => module.MouseApp),
  }),
  defineApp({
    id: 'keyboard.cpl',
    executables: ['keyboard.cpl'],
    nameKey: 'apps.keyboard',
    icons: sameIcon(KeyboardIcon),
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 455 },
    load: () => import('./Panels/main').then((module) => module.KeyboardApp),
  }),
  defineApp({
    id: 'access.cpl',
    executables: ['access.cpl'],
    nameKey: 'apps.accessibility',
    icons: sameIcon(AccessibilityIcon),
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 455 },
    load: () => import('./Panels/main').then((module) => module.AccessibilityApp),
  }),
  defineApp({
    id: 'powercfg.cpl',
    executables: ['powercfg.cpl'],
    nameKey: 'apps.power',
    icons: sameIcon(PowerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 455 },
    load: () => import('./Panels/main').then((module) => module.PowerApp),
  }),
  defineApp({
    id: 'sapi.cpl',
    executables: ['sapi.cpl'],
    nameKey: 'apps.speech',
    icons: sameIcon(SpeechIcon),
    multiInstance: false,
    defaultWindowSize: { width: 410, height: 410 },
    load: () => import('./Panels/main').then((module) => module.SpeechApp),
  }),
  defineApp({
    id: 'joy.cpl',
    executables: ['joy.cpl'],
    nameKey: 'apps.gameControllers',
    icons: sameIcon(GamepadIcon),
    multiInstance: false,
    defaultWindowSize: { width: 400, height: 380 },
    load: () => import('./Panels/main').then((module) => module.GameControllersApp),
  }),
  defineApp({
    id: 'firewall.cpl',
    executables: ['firewall.cpl'],
    nameKey: 'apps.firewall',
    icons: sameIcon(FirewallIcon),
    multiInstance: false,
    defaultWindowSize: { width: 488, height: 516 },
    load: () => import('./Panels/main').then((module) => module.FirewallApp),
  }),
  defineApp({
    id: 'wuaucpl.cpl',
    executables: ['wuaucpl.cpl'],
    nameKey: 'apps.automaticUpdates',
    icons: sameIcon(AutomaticUpdatesIcon),
    multiInstance: false,
    defaultWindowSize: { width: 457, height: 489 },
    load: () => import('./Panels/main').then((module) => module.UpdatesApp),
  }),
  defineApp({
    id: 'wscui.cpl',
    executables: ['wscui.cpl'],
    nameKey: 'apps.securityCenter',
    icons: sameIcon(SecurityIcon),
    multiInstance: false,
    defaultWindowSize: { width: 640, height: 566 },
    load: () => import('./Panels/main').then((module) => module.SecurityCenterApp),
  }),
  defineApp<NetworkStatusLaunchArgs>({
    id: 'ncstatus.exe',
    executables: ['ncstatus.exe'],
    nameKey: 'apps.networkStatus',
    icons: sameIcon(LanIcon),
    multiInstance: false,
    defaultWindowSize: { width: 370, height: 430 },
    load: () => import('./Panels/main').then((module) => module.NetworkStatusApp),
  }),
  defineApp({
    id: 'prnwiz.exe',
    executables: ['prnwiz.exe'],
    nameKey: 'apps.addPrinter',
    icons: sameIcon(PrinterIcon),
    multiInstance: false,
    defaultWindowSize: { width: 505, height: 400 },
    load: () => import('./Panels/main').then((module) => module.AddPrinterApp),
  }),
  defineApp<PrintQueueLaunchArgs>({
    id: 'prnqueue.exe',
    executables: ['prnqueue.exe'],
    nameKey: 'apps.printQueue',
    icons: sameIcon(PrinterIcon),
    multiInstance: true,
    defaultWindowSize: { width: 560, height: 300 },
    load: () => import('./Panels/main').then((module) => module.PrintQueueApp),
  }),
  defineApp<FontViewerLaunchArgs>({
    id: 'fontview.exe',
    executables: ['fontview.exe'],
    nameKey: 'apps.fontViewer',
    icons: sameIcon(FontFileIcon),
    multiInstance: true,
    defaultWindowSize: { width: 620, height: 480 },
    load: () => import('./Panels/main').then((module) => module.FontViewerApp),
  }),
  defineApp({
    id: 'narrator.exe',
    executables: ['narrator.exe'],
    programFolder: 'accessibility',
    nameKey: 'apps.narrator',
    icons: sameIcon(SpeechIcon),
    multiInstance: false,
    defaultWindowSize: { width: 330, height: 220 },
    load: () => import('./Accessories/main').then((module) => module.NarratorApp),
  }),
  defineApp({
    id: 'osk.exe',
    executables: ['osk.exe'],
    programFolder: 'accessibility',
    nameKey: 'apps.onScreenKeyboard',
    icons: sameIcon(OnScreenKeyboardIcon),
    multiInstance: false,
    defaultWindowSize: { width: 612, height: 195 },
    load: () => import('./Accessories/main').then((module) => module.OnScreenKeyboardApp),
  }),
  defineApp({
    id: 'charmap.exe',
    executables: ['charmap.exe'],
    programFolder: 'systemTools',
    nameKey: 'apps.characterMap',
    icons: sameIcon(CharacterMapIcon),
    multiInstance: false,
    defaultWindowSize: { width: 500, height: 370 },
    load: () => import('./SystemTools/main').then((module) => module.CharacterMapApp),
  }),
  defineApp({
    id: 'dfrg.msc',
    executables: ['dfrg.msc'],
    programFolder: 'systemTools',
    nameKey: 'apps.defragmenter',
    icons: sameIcon(DefragmenterIcon),
    multiInstance: false,
    defaultWindowSize: { width: 600, height: 420 },
    load: () => import('./SystemTools/main').then((module) => module.DefragmenterApp),
  }),
  defineApp({
    id: 'msinfo32.exe',
    executables: ['msinfo32.exe'],
    programFolder: 'systemTools',
    nameKey: 'apps.systemInformation',
    icons: sameIcon(SystemInformationIcon),
    multiInstance: false,
    defaultWindowSize: { width: 680, height: 440 },
    load: () => import('./SystemTools/main').then((module) => module.SystemInformationApp),
  }),
  defineApp({
    id: 'cleanmgr.exe',
    executables: ['cleanmgr.exe'],
    programFolder: 'systemTools',
    nameKey: 'apps.diskCleanup',
    icons: sameIcon(DiskCleanupIcon),
    multiInstance: false,
    defaultWindowSize: { width: 390, height: 125 },
    load: () => import('./SystemTools/main').then((module) => module.DiskCleanupApp),
  }),
  defineApp({
    id: 'stormgmt.msc',
    executables: ['stormgmt.msc', 'stormgmt.exe'],
    programFolder: 'systemTools',
    nameKey: 'apps.storageManager',
    icons: sameIcon(StorageIcon),
    multiInstance: false,
    defaultWindowSize: { width: 780, height: 500 },
    load: () => import('./StorageManager/main').then((module) => module.StorageManagerApp),
  }),
  defineApp({
    id: 'sndvol32.exe',
    executables: ['sndvol32.exe'],
    programFolder: 'entertainment',
    nameKey: 'apps.volumeControl',
    icons: sameIcon(VolumeMixerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 561, height: 300 },
    load: () => import('./SystemTools/main').then((module) => module.VolumeMixerApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'sndrec32.exe',
    executables: ['sndrec32.exe'],
    programFolder: 'entertainment',
    nameKey: 'apps.soundRecorder',
    icons: sameIcon(SoundRecorderIcon),
    multiInstance: false,
    defaultWindowSize: { width: 276, height: 159 },
    load: () => import('./SystemTools/main').then((module) => module.SoundRecorderApp),
  }),
  defineApp<MailLaunchArgs>({
    id: 'msimn.exe',
    executables: ['msimn.exe'],
    nameKey: 'apps.outlookExpress',
    icons: sameIcon(OutlookIcon),
    multiInstance: false,
    defaultWindowSize: { width: 780, height: 540 },
    load: () => import('./Mail/main').then((module) => module.OutlookExpressApp),
  }),
  defineApp({
    id: 'wab.exe',
    executables: ['wab.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.addressBook',
    icons: sameIcon(AddressBookIcon),
    multiInstance: false,
    defaultWindowSize: { width: 720, height: 375 },
    load: () => import('./Mail/addressBook').then((module) => module.AddressBookApp),
  }),
  defineApp({
    id: 'msmsgs.exe',
    executables: ['msmsgs.exe'],
    nameKey: 'apps.windowsMessenger',
    icons: sameIcon(MessengerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 250, height: 430 },
    load: () => import('./Messenger/main').then((module) => module.MessengerApp),
  }),
  defineApp({
    id: 'msoobe.exe',
    executables: ['msoobe.exe'],
    nameKey: 'apps.activation',
    icons: sameIcon(ActivationIcon),
    multiInstance: false,
    defaultWindowSize: { width: 500, height: 360 },
    load: () => import('./Welcome/main').then((module) => module.ActivationApp),
  }),
  defineApp({
    id: 'tourstart.exe',
    executables: ['tourstart.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.tour',
    icons: sameIcon(TourIcon),
    multiInstance: false,
    defaultWindowSize: { width: 700, height: 480 },
    load: () => import('./Welcome/main').then((module) => module.TourApp),
  }),
  defineApp({
    id: 'compmgmt.msc',
    executables: ['compmgmt.msc'],
    nameKey: 'apps.computerManagement',
    icons: sameIcon(ManagementIcon),
    multiInstance: false,
    defaultWindowSize: { width: 760, height: 480 },
    load: () => import('./Administration/main').then((module) => module.ComputerManagementApp),
  }),
  defineApp({
    id: 'devmgmt.msc',
    executables: ['devmgmt.msc'],
    nameKey: 'apps.deviceManager',
    icons: sameIcon(DeviceManagerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 560, height: 440 },
    load: () => import('./Administration/main').then((module) => module.DeviceManagerApp),
  }),
  defineApp<UpdateDriverLaunchArgs>({
    id: 'newdev.dll',
    executables: ['newdev.dll'],
    nameKey: 'apps.updateDriver',
    icons: sameIcon(DeviceManagerIcon),
    multiInstance: true,
    defaultWindowSize: { width: 503, height: 392 },
    load: () => import('./Administration/main').then((module) => module.UpdateDriverApp),
  }),
  defineApp<DriverSetupLaunchArgs>({
    id: 'drvsetup.exe',
    executables: ['drvsetup.exe'],
    nameKey: 'apps.driverSetup',
    icons: sameIcon(DriverSetupIcon),
    multiInstance: true,
    defaultWindowSize: { width: 503, height: 392 },
    load: () => import('./DriverSetup/main').then((module) => module.DriverSetupApp),
  }),
  defineApp({
    id: 'uxpatch.exe',
    executables: ['uxpatch.exe'],
    nameKey: 'apps.stylePatcher',
    icons: sameIcon(DriverSetupIcon),
    multiInstance: false,
    defaultWindowSize: { width: 380, height: 268 },
    load: () => import('./StylePatcher/main').then((module) => module.StylePatcherApp),
  }),
  defineApp({
    id: 'eventvwr.msc',
    executables: ['eventvwr.msc', 'eventvwr.exe'],
    nameKey: 'apps.eventViewer',
    icons: sameIcon(EventViewerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 768, height: 430 },
    load: () => import('./Administration/main').then((module) => module.EventViewerApp),
  }),
  defineApp({
    id: 'services.msc',
    executables: ['services.msc'],
    nameKey: 'apps.services',
    icons: sameIcon(ServicesIcon),
    multiInstance: false,
    defaultWindowSize: { width: 780, height: 480 },
    load: () => import('./Administration/main').then((module) => module.ServicesApp),
  }),
  defineApp({
    id: 'msconfig.exe',
    executables: ['msconfig.exe'],
    nameKey: 'apps.systemConfiguration',
    icons: sameIcon(MsconfigIcon),
    multiInstance: false,
    defaultWindowSize: { width: 520, height: 430 },
    load: () => import('./Administration/main').then((module) => module.SystemConfigurationApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'moviemk.exe',
    executables: ['moviemk.exe'],
    installedSize: 6.2,
    nameKey: 'apps.movieMaker',
    icons: sameIcon(MovieMakerIcon),
    opens: ['mswmm'],
    multiInstance: true,
    defaultWindowSize: { width: 800, height: 560 },
    load: () => import('./MovieMaker/main').then((module) => module.MovieMakerApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'mplayer2.exe',
    executables: ['mplayer2.exe'],
    nameKey: 'apps.moviePlayer',
    icons: sameIcon(MediaPlayerIcon),
    opens: ['wmv'],
    multiInstance: true,
    defaultWindowSize: { width: 420, height: 410 },
    load: () => import('./MovieMaker/main').then((module) => module.MoviePlayerApp),
  }),
  defineApp({
    id: 'sol.exe',
    executables: ['sol.exe'],
    programFolder: 'games',
    installedSize: 0.06,
    nameKey: 'apps.solitaire',
    icons: sameIcon(SolitaireIcon),
    multiInstance: true,
    defaultWindowSize: { width: 585, height: 396 },
    load: () => import('./Solitaire/main').then((module) => module.SolitaireApp),
  }),
  defineApp({
    id: 'freecell.exe',
    executables: ['freecell.exe'],
    programFolder: 'games',
    installedSize: 0.05,
    nameKey: 'apps.freecell',
    icons: sameIcon(FreeCellIcon),
    multiInstance: true,
    defaultWindowSize: { width: 640, height: 452 },
    load: () => import('./FreeCell/main').then((module) => module.FreeCellApp),
  }),
  defineApp({
    id: 'spider.exe',
    executables: ['spider.exe'],
    programFolder: 'games',
    installedSize: 0.51,
    nameKey: 'apps.spider',
    icons: sameIcon(SpiderIcon),
    multiInstance: true,
    defaultWindowSize: { width: 840, height: 600 },
    load: () => import('./Spider/main').then((module) => module.SpiderApp),
  }),
  defineApp({
    id: 'mshearts.exe',
    executables: ['mshearts.exe'],
    programFolder: 'games',
    installedSize: 0.12,
    nameKey: 'apps.hearts',
    icons: sameIcon(HeartsIcon),
    multiInstance: true,
    defaultWindowSize: { width: 548, height: 516 },
    load: () => import('./Hearts/main').then((module) => module.HeartsApp),
  }),
  defineApp({
    id: 'reversi.exe',
    executables: ['reversi.exe', 'rvsezm.exe'],
    programFolder: 'games',
    installedSize: 0.04,
    nameKey: 'apps.reversi',
    icons: sameIcon(ReversiIcon),
    multiInstance: true,
    defaultWindowSize: { width: 400, height: 470 },
    load: () => import('./BoardGames/main').then((module) => module.ReversiApp),
  }),
  defineApp({
    id: 'checkers.exe',
    executables: ['checkers.exe', 'chkrzm.exe'],
    programFolder: 'games',
    installedSize: 0.04,
    nameKey: 'apps.checkers',
    icons: sameIcon(CheckersIcon),
    multiInstance: true,
    defaultWindowSize: { width: 400, height: 470 },
    load: () => import('./BoardGames/main').then((module) => module.CheckersApp),
  }),
  defineApp({
    // Pas de `defaultWindowSize` : le Démineur déduit la taille de sa fenêtre
    // de la géométrie de sa grille.
    id: 'winmine.exe',
    executables: ['winmine.exe'],
    programFolder: 'games',
    installedSize: 0.12,
    nameKey: 'apps.minesweeper',
    icons: sameIcon(MinesweeperIcon),
    multiInstance: false,
    desktop: [{ id: 'minesweeper' }],
    load: () => import('./Minesweeper/main').then((module) => module.MinesweeperApp),
  }),
  defineApp({
    id: 'grostemps.exe',
    executables: ['grostemps.exe', 'pinball.exe'],
    programFolder: 'games',
    nameKey: 'apps.heavyWeather',
    icons: sameIcon(HeavyWeatherIcon),
    multiInstance: false,
    defaultWindowSize: { width: 616, height: 644 },
    load: () => import('./HeavyWeather/main').then((module) => module.HeavyWeatherApp),
  }),
  defineApp({
    id: 'shvlzm.exe',
    executables: ['shvlzm.exe'],
    programFolder: 'games',
    nameKey: 'apps.internetSpades',
    icons: sameIcon(InternetSpadesIcon),
    multiInstance: false,
    defaultWindowSize: { width: 626, height: 515 },
    load: () => import('./ZoneGames/main').then((module) => module.SpadesApp),
  }),
  defineApp({
    id: 'bckgzm.exe',
    executables: ['bckgzm.exe'],
    programFolder: 'games',
    nameKey: 'apps.internetBackgammon',
    icons: sameIcon(InternetBackgammonIcon),
    multiInstance: false,
    defaultWindowSize: { width: 648, height: 532 },
    load: () => import('./ZoneGames/main').then((module) => module.BackgammonApp),
  }),
  defineApp({
    id: 'rstrui.exe',
    executables: ['rstrui.exe'],
    programFolder: 'systemTools',
    nameKey: 'apps.systemRestore',
    icons: sameIcon(SystemRestoreIcon),
    multiInstance: false,
    defaultWindowSize: { width: 776, height: 573 },
    load: () => import('./SystemRestore/main').then((module) => module.SystemRestoreApp),
  }),
  defineApp({
    id: 'mstask.exe',
    executables: ['mstask.exe'],
    programFolder: 'systemTools',
    nameKey: 'apps.scheduledTasks',
    icons: sameIcon(ScheduledTasksIcon),
    multiInstance: false,
    defaultWindowSize: { width: 640, height: 440 },
    load: () => import('./ScheduledTasks/main').then((module) => module.ScheduledTasksApp),
  }),
  defineApp({
    id: 'perfmon.msc',
    executables: ['perfmon.msc', 'perfmon.exe'],
    nameKey: 'apps.performance',
    icons: sameIcon(PerformanceIcon),
    multiInstance: false,
    defaultWindowSize: { width: 800, height: 560 },
    load: () => import('./Performance/main').then((module) => module.PerformanceApp),
  }),
  defineApp({
    id: 'dxdiag.exe',
    executables: ['dxdiag.exe'],
    nameKey: 'apps.dxdiag',
    icons: sameIcon(DxdiagIcon),
    multiInstance: false,
    defaultWindowSize: { width: 732, height: 533 },
    load: () => import('./DxDiag/main').then((module) => module.DxDiagApp),
  }),
  defineApp({
    id: 'magnify.exe',
    executables: ['magnify.exe'],
    programFolder: 'accessibility',
    nameKey: 'apps.magnifier',
    icons: sameIcon(MagnifierIcon),
    multiInstance: false,
    defaultWindowSize: { width: 288, height: 326 },
    load: () => import('./Magnifier/main').then((module) => module.MagnifierApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'mstsc.exe',
    executables: ['mstsc.exe'],
    opens: ['rdp'],
    programFolder: 'communications',
    nameKey: 'apps.remoteDesktop',
    icons: sameIcon(RemoteDesktopIcon),
    multiInstance: false,
    defaultWindowSize: { width: 411, height: 212 },
    load: () => import('./RemoteDesktop/main').then((module) => module.RemoteDesktopApp),
  }),
  // Comme sous Windows XP, elle ne se lance que par « Exécuter ».
  defineApp({
    id: 'winchat.exe',
    executables: ['winchat.exe'],
    nameKey: 'apps.winChat',
    icons: sameIcon(WinChatIcon),
    multiInstance: false,
    defaultWindowSize: { width: 460, height: 340 },
    load: () => import('./WinChat/main').then((module) => module.WinChatApp),
  }),
  // Ouvertes par le menu Outils de l'Explorateur.
  defineApp<MapDriveLaunchArgs>({
    id: 'netdrive.exe',
    executables: ['netdrive.exe'],
    nameKey: 'apps.mapDrive',
    icons: sameIcon(NetworkDriveIcon),
    multiInstance: false,
    defaultWindowSize: { width: 546, height: 330 },
    load: () => import('./NetworkDrives/main').then((module) => module.MapDriveApp),
  }),
  defineApp({
    id: 'netunmap.exe',
    executables: ['netunmap.exe'],
    nameKey: 'apps.unmapDrive',
    icons: sameIcon(NetworkDriveIcon),
    multiInstance: false,
    defaultWindowSize: { width: 456, height: 357 },
    load: () => import('./NetworkDrives/main').then((module) => module.UnmapDriveApp),
  }),
  // Ouverte par « shutdown -i ».
  defineApp({
    id: 'shutdown.exe',
    executables: ['shutdown.exe'],
    nameKey: 'apps.remoteShutdown',
    icons: sameIcon(PowerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 350, height: 542 },
    load: () => import('./RemoteShutdown/main').then((module) => module.RemoteShutdownApp),
  }),
  defineApp({
    id: 'dialer.exe',
    executables: ['dialer.exe'],
    programFolder: 'communications',
    nameKey: 'apps.phoneDialer',
    icons: sameIcon(PhoneDialerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 600, height: 400 },
    load: () => import('./PhoneDialer/main').then((module) => module.PhoneDialerApp),
  }),
  defineApp({
    id: 'clipbrd.exe',
    executables: ['clipbrd.exe'],
    nameKey: 'apps.clipBook',
    icons: sameIcon(ClipbookIcon),
    multiInstance: false,
    defaultWindowSize: { width: 560, height: 380 },
    load: () => import('./ClipBook/main').then((module) => module.ClipBookApp),
  }),
  // --- Lecteurs amovibles ---
  defineApp<DriveLaunchArgs>({
    id: 'format.com',
    executables: ['format.com'],
    nameKey: 'apps.format',
    icons: sameIcon(FloppyIcon),
    multiInstance: false,
    defaultWindowSize: { width: 272, height: 401 },
    load: () => import('./Drives/main').then((module) => module.FormatApp),
  }),
  defineApp<DriveLaunchArgs>({
    id: 'insertdisk.exe',
    executables: ['insertdisk.exe'],
    nameKey: 'apps.insertDisc',
    icons: sameIcon(CdIcon),
    multiInstance: false,
    defaultWindowSize: { width: 386, height: 268 },
    load: () => import('./Drives/main').then((module) => module.InsertApp),
  }),
  defineApp<DriveLaunchArgs>({
    id: 'autoplay.exe',
    executables: ['autoplay.exe'],
    nameKey: 'apps.autoPlay',
    icons: sameIcon(CdIcon),
    multiInstance: false,
    defaultWindowSize: { width: 346, height: 367 },
    load: () => import('./Drives/main').then((module) => module.AutoPlayApp),
  }),
  defineApp<BurnLaunchArgs>({
    id: 'cdburn.exe',
    executables: ['cdburn.exe'],
    nameKey: 'apps.burn',
    icons: sameIcon(BurnIcon),
    multiInstance: false,
    defaultWindowSize: { width: 503, height: 392 },
    load: () => import('./Drives/main').then((module) => module.BurnApp),
  }),
  defineApp<ExtractLaunchArgs>({
    id: 'zipfldr.dll',
    executables: ['zipfldr.dll'],
    nameKey: 'apps.extract',
    icons: sameIcon(CompressedFolderIcon),
    multiInstance: true,
    defaultWindowSize: { width: 503, height: 392 },
    load: () => import('./ShellWizards/main').then((module) => module.ExtractApp),
  }),
  defineApp<ShortcutLaunchArgs>({
    id: 'newlinkhere.exe',
    executables: ['newlinkhere.exe'],
    nameKey: 'apps.newShortcut',
    icons: sameIcon(NewShortcutIcon),
    multiInstance: true,
    defaultWindowSize: { width: 467, height: 325 },
    load: () => import('./ShellWizards/main').then((module) => module.ShortcutApp),
  }),
  defineApp({
    id: 'fldrclnr.dll',
    executables: ['fldrclnr.dll'],
    nameKey: 'apps.desktopCleanup',
    icons: sameIcon(DesktopCleanupIcon),
    multiInstance: false,
    defaultWindowSize: { width: 503, height: 392 },
    load: () => import('./ShellWizards/main').then((module) => module.DesktopCleanupApp),
  }),
  defineApp({
    id: 'hotplug.dll',
    executables: ['hotplug.dll'],
    nameKey: 'apps.safeRemoval',
    icons: sameIcon(SafeRemovalIcon),
    multiInstance: false,
    defaultWindowSize: { width: 423, height: 430 },
    load: () => import('./Drives/main').then((module) => module.SafeRemovalApp),
  }),
  defineApp({
    id: 'setup.exe',
    executables: ['setup.exe'],
    nameKey: 'apps.windowsSetup',
    icons: sameIcon(CdRomIcon),
    multiInstance: false,
    defaultWindowSize: { width: 646, height: 509 },
    load: () => import('./Drives/main').then((module) => module.WindowsSetupApp),
  }),
];

// ---------------------------------------------------------------------------
// Recherche
// ---------------------------------------------------------------------------

/** Nom d'une application dans la langue de l'utilisateur. */
export const getAppName = (app: Pick<AppManifest, 'nameKey'>): string => i18n.t(app.nameKey);

/** Retrouve une application par son identifiant (ex: `taskmgr.exe`). */
export const getAppById = (id: string): AppDefinition | undefined =>
  APP_REGISTRY.find((app) => app.id === id);

/**
 * Extrait le nom d'exécutable d'une ligne de commande saisie dans « Exécuter » :
 * premier mot (ou chaîne entre guillemets), sans son chemin, en minuscules.
 * Les arguments éventuels sont ignorés.
 */
export const parseExecutableName = (command: string): string | null => {
  const trimmed = command.trim();
  if (!trimmed) return null;

  const quotedMatch = trimmed.match(/^"([^"]+)"/);
  const token = quotedMatch?.[1] || trimmed.split(/\s+/)[0];
  const baseName = token.split(/[\\/]/).pop()?.trim().toLowerCase();

  return baseName || null;
};

/**
 * Retrouve une application par un nom d'exécutable, sans tenir compte de la
 * casse (comme Windows XP). L'extension `.exe` est facultative : `notepad`
 * trouve `notepad.exe`.
 */
export const findAppByExecutable = (executable: string): AppDefinition | undefined => {
  const name = executable.trim().toLowerCase();
  if (!name) return undefined;

  const candidates = [name, `${name}.exe`];
  return APP_REGISTRY.find((app) =>
    app.executables.some((known) => candidates.includes(known.toLowerCase()))
  );
};

/** Applications qui ouvrent un fichier, celle par défaut en tête. */
export const getAppsForFile = (name: string): AppDefinition[] =>
  APP_REGISTRY.filter((app) => app.opens?.includes(extensionOf(name)));

/** Retrouve l'application désignée par une ligne de commande de « Exécuter ». */
export const findAppByCommand = (command: string): AppDefinition | undefined => {
  const executable = parseExecutableName(command);
  return executable ? findAppByExecutable(executable) : undefined;
};

// ---------------------------------------------------------------------------
// Raccourcis
// ---------------------------------------------------------------------------

const resolveShortcut = (app: AppDefinition, shortcut: AppShortcut): ResolvedShortcut => ({
  id: shortcut.id,
  appId: app.id,
  labelKey: shortcut.labelKey ?? app.nameKey,
  icon: shortcut.icon ?? app.icons.medium,
  args: shortcut.args,
});

/** Les icônes du bureau, dans l'ordre du registre. */
export const getDesktopShortcuts = (): ResolvedShortcut[] =>
  APP_REGISTRY.flatMap((app) => (app.desktop ?? []).map((shortcut) => resolveShortcut(app, shortcut)));

/** Les entrées du menu Démarrer tenues par une application. */
export const getStartMenuShortcuts = (): ResolvedShortcut[] =>
  APP_REGISTRY.flatMap((app) => (app.startMenu ?? []).map((shortcut) => resolveShortcut(app, shortcut)));

/** L'application qui occupe un emplacement du menu Démarrer. */
export const getStartMenuShortcut = (slot: StartMenuSlot): ResolvedShortcut | undefined =>
  getStartMenuShortcuts().find((shortcut) => shortcut.id === slot);

/** Les applications d'un dossier de « Tous les programmes ». */
export const getProgramShortcuts = (folder: ProgramFolder): ResolvedShortcut[] =>
  APP_REGISTRY.filter((app) => app.programFolder === folder).map((app) =>
    resolveShortcut(app, { id: app.id, icon: app.icons.xsmall })
  );
