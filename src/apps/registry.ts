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
import WordPadIcon16 from '@/assets/program-icons/wordpad.exe_14_128-7.png';
import WordPadIcon32 from '@/assets/program-icons/wordpad.exe_14_128-6.png';
import CommandPromptIcon from '@/assets/icons/cmd.svg';
import InternetExplorerIcon48 from '@/assets/program-icons/IEXPLORE.EXE_14_32528-6.png';
import InternetExplorerIcon32 from '@/assets/program-icons/IEXPLORE.EXE_14_32528-7.png';
import InternetExplorerIcon16 from '@/assets/program-icons/IEXPLORE.EXE_14_32528-8.png';
import MediaPlayerIcon48 from '@/assets/program-icons/wmplayer.exe_14_IDR_MAINFRAME-6.png';
import MediaPlayerIcon32 from '@/assets/program-icons/wmplayer.exe_14_IDR_MAINFRAME-7.png';
import MediaPlayerIcon16 from '@/assets/program-icons/wmplayer.exe_14_IDR_MAINFRAME-8.png';
import ImageFileIcon from '@/assets/icons/image-file.svg';
import SolitaireIcon from '@/assets/icons/solitaire.svg';
import FreeCellIcon from '@/assets/icons/freecell.svg';
import SpiderIcon from '@/assets/icons/spider.svg';
import HeartsIcon32 from '@/assets/program-icons/hrtzzm.exe_14_IDI_ICON-6.png';
import HeartsIcon16 from '@/assets/program-icons/hrtzzm.exe_14_IDI_ICON-7.png';
import ReversiIcon32 from '@/assets/program-icons/Rvsezm.exe_14_IDI_ICON-6.png';
import ReversiIcon16 from '@/assets/program-icons/Rvsezm.exe_14_IDI_ICON-7.png';
import CheckersIcon32 from '@/assets/program-icons/chkrzm.exe_14_IDI_ICON-6.png';
import CheckersIcon16 from '@/assets/program-icons/chkrzm.exe_14_IDI_ICON-7.png';
import CommandPromptSmallIcon from '@/assets/icons/command-prompt-small.svg';
import VolumeMixerSmallIcon from '@/assets/icons/mixer-small.svg';
import SoundRecorderSmallIcon from '@/assets/icons/recorder-small.svg';
import OnScreenKeyboardIcon from '@/assets/icons/on-screen-keyboard.svg';
import KeyboardIcon from '@/assets/icons/keyboard.svg';
import MouseIcon from '@/assets/icons/mouse.svg';
import AccessibilityIcon from '@/assets/icons/accessibility.svg';
import PowerIcon from '@/assets/icons/power.svg';
import GamepadIcon from '@/assets/icons/gamepad.svg';
import SecurityIcon from '@/assets/icons/security.svg';
import LanIcon from '@/assets/icons/lan.svg';
import PrinterIcon from '@/assets/icons/printer.svg';
import FontFileIcon from '@/assets/icons/font-file.svg';
import SpeechIcon from '@/assets/program-icons/sapi.cpl_14_138-6.png';
import WindowsUpdateIcon from '@/assets/windows-icons/shell32.dll_14_47-8.png';
import type { FontViewerLaunchArgs, NetworkStatusLaunchArgs, PrintQueueLaunchArgs } from './Panels/main';
import CharacterMapIcon from '@/assets/icons/charmap.svg';
import DefragmenterIcon from '@/assets/icons/defrag.svg';
import DiskCleanupIcon from '@/assets/icons/cleanup.svg';
import SystemInformationIcon from '@/assets/program-icons/msinfo32.exe_14_128-6.png';
import SystemInformationSmallIcon from '@/assets/program-icons/msinfo32.exe_14_128-7.png';
import VolumeMixerIcon from '@/assets/icons/mixer.svg';
import RegistryEditorIcon from '@/assets/icons/regedit.svg';
import SoundRecorderIcon from '@/assets/icons/recorder.svg';
import OutlookIcon48 from '@/assets/program-icons/msoeres.dll_14_52-6.png';
import OutlookIcon32 from '@/assets/program-icons/msoeres.dll_14_52-7.png';
import OutlookIcon16 from '@/assets/program-icons/msoeres.dll_14_52-8.png';
import AddressBookIcon32 from '@/assets/program-icons/wab.exe_14_IDI_ICON_ABOOK-6.png';
import AddressBookIcon16 from '@/assets/program-icons/wab.exe_14_IDI_ICON_ABOOK-7.png';
import type { MailLaunchArgs } from './Mail/main';
import MessengerIcon from '@/assets/icons/messenger.svg';
import ActivationIcon16 from '@/assets/windows-icons/migpwd.exe_14_103-6.png';
import TourIcon32 from '@/assets/windows-icons/tourstrt.exe_14_100-7.png';
import ManagementIcon from '@/assets/icons/computer-management.svg';
import DeviceManagerIcon from '@/assets/icons/device-manager.svg';
import EventViewerIcon from '@/assets/icons/event-viewer.svg';
import ServicesIcon from '@/assets/icons/services.svg';
import MsconfigIcon from '@/assets/icons/msconfig.svg';
import MovieMakerIcon48 from '@/assets/program-icons/moviemk.exe_14_128-6.png';
import MovieMakerIcon32 from '@/assets/program-icons/moviemk.exe_14_128-7.png';
import MovieMakerIcon16 from '@/assets/program-icons/moviemk.exe_14_128-8.png';
import PaintIcon from '@/assets/icons/paint.svg';
import type { PictureViewerLaunchArgs } from './PictureViewer/main';
import type { CommandPromptLaunchArgs } from './CommandPrompt/main';
import HelpIcon from '@/assets/windows-icons/shell32.dll_14_263-10.png';
import type { HelpLaunchArgs } from './HelpCenter/openHelp';
import type { InternetExplorerLaunchArgs } from './InternetExplorer/main';
import type { MediaPlayerLaunchArgs } from './MediaPlayer/main';
import { AUDIO_EXTENSIONS, extensionOf, IMAGE_EXTENSIONS, TEXT_EXTENSIONS } from '@/common/fs';
import { COMPUTER, CONTROL_PANEL, NETWORK_PLACES, SPECIAL_PATHS, TRASH } from './Explorer/locations';
import type { ExplorerLaunchArgs } from './Explorer/locations';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import type { AddRemoveLaunchArgs } from './AddRemovePrograms/main';
import type { DisplayLaunchArgs } from './DisplayProperties/main';

// Explorateur : icône « Poste de travail » multi-tailles (16/24/32/48), pour
// éviter le débordement dans la barre des tâches et le Gestionnaire (16px).
import ExplorerIcon48 from '@/assets/windows-icons/mycomputer-48.png';
import ExplorerIcon32 from '@/assets/windows-icons/mycomputer-32.png';
import ExplorerIcon24 from '@/assets/windows-icons/mycomputer-24.png';
import ExplorerIcon16 from '@/assets/windows-icons/mycomputer-16.png';
import DesktopMyComputerIcon from '@/assets/windows-icons/explorer.exe_14_100-9.png';
import DesktopMyDocumentsIcon from '@/assets/windows-icons/shell32.dll_14_235-9.png';
import DesktopNetworkIcon from '@/assets/windows-icons/shell32.dll_14_47-8.png';
import DesktopRecycleBinIcon from '@/assets/windows-icons/shell32.dll_14_254-7.png';
import StartMyDocumentsIcon from '@/assets/windows-icons/mydocs.dll_14_100-10.png';
import StartMyPicturesIcon from '@/assets/windows-icons/mydocs.dll_14_101-10.png';
import StartMyMusicIcon from '@/assets/windows-icons/shell32.dll_14_237-10.png';
import StartMyComputerIcon from '@/assets/windows-icons/explorer.exe_14_100-10.png';

import NotepadIcon32 from '@/assets/windows-icons/file-text-32.png';
import NotepadIcon16 from '@/assets/windows-icons/file-text-16.png';

import TaskManagerIcon32 from '@/assets/windows-icons/taskmgr-icon-32.png';
import TaskManagerIcon16 from '@/assets/windows-icons/taskmgr-icon-16.png';

// Icône authentique « Comptes d'utilisateurs » (nusrmgr.cpl) aux bonnes tailles :
// -6 = 48×48, -7 = 32×32, -8 = 16×16. Le xsmall DOIT être un vrai 16×16, sans quoi
// la taskbar / barre de titre / gestionnaire des tâches l'affichent sur-dimensionné.
import UserAccountsIcon48 from '@/assets/windows-icons/nusrmgr.cpl_14_200-6.png';
import UserAccountsIcon32 from '@/assets/windows-icons/nusrmgr.cpl_14_200-7.png';
import UserAccountsIcon16 from '@/assets/windows-icons/nusrmgr.cpl_14_200-8.png';
import StartControlPanelIcon from '@/assets/windows-icons/shell32.dll_14_137-10.png';

import CalculatorIcon32 from '@/assets/windows-icons/calc.exe_14_SC-6.png';
import DisplayIcon from '@/assets/windows-icons/desk.cpl_14_40-6.png';
import AddRemoveIcon from '@/assets/windows-icons/appwiz.cpl_14_1503.png';
import SystemIcon16 from '@/assets/windows-icons/sysdm.cpl_14_9-9.png';
import ClockIcon from '@/assets/icons/clock.svg';
import SoundIcon from '@/assets/icons/sound.svg';
import RegionIcon from '@/assets/icons/region.svg';

import MinesweeperIcon32 from '@/assets/windows-icons/winmine.exe_14_100-6.png';
import MinesweeperIcon16 from '@/assets/windows-icons/winmine.exe_14_100-7.png';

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

/** Un dessin 32×32 et un 16×16 : ce que contiennent la plupart des programmes. */
const twoIcons = (medium: string, xsmall: string): AppManifest['icons'] => ({ large: medium, medium, small: medium, xsmall });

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
    icons: {
      large: ExplorerIcon48,
      medium: ExplorerIcon32,
      small: ExplorerIcon24,
      xsmall: ExplorerIcon16,
    },
    multiInstance: true,
    defaultWindowSize: { width: 760, height: 540 },
    desktop: [
      { id: 'my-computer', labelKey: 'places.myComputer', icon: DesktopMyComputerIcon, args: { location: COMPUTER } },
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
      { id: 'my-computer', labelKey: 'places.myComputer', icon: StartMyComputerIcon, args: { location: COMPUTER } },
      { id: 'control-panel', labelKey: 'apps.controlPanel', icon: StartControlPanelIcon, args: { location: CONTROL_PANEL } },
    ],
    load: () => import('./Explorer/main').then((module) => module.ExplorerApp),
  }),
  defineApp({
    id: 'taskmgr.exe',
    executables: ['taskmgr.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.taskManager',
    icons: {
      large: TaskManagerIcon32,
      medium: TaskManagerIcon32,
      small: TaskManagerIcon32,
      xsmall: TaskManagerIcon16,
    },
    multiInstance: false,
    defaultWindowSize: { width: 404, height: 455 },
    desktop: [{ id: 'task-manager', labelKey: 'apps.taskManagerShort' }],
    load: () => import('./TaskManager/main').then((module) => module.TaskManagerApp),
  }),
  defineApp({
    id: 'nusrmgr.cpl',
    executables: ['nusrmgr.cpl'],
    nameKey: 'apps.userAccounts',
    icons: {
      large: UserAccountsIcon48,
      medium: UserAccountsIcon32,
      small: UserAccountsIcon32,
      xsmall: UserAccountsIcon16,
    },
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
    icons: sameIcon(CalculatorIcon32),
    multiInstance: true,
    load: () => import('./Calculator/main').then((module) => module.CalculatorApp),
  }),
  defineApp<CommandPromptLaunchArgs>({
    id: 'cmd.exe',
    executables: ['cmd.exe', 'command.com'],
    programFolder: 'accessories',
    nameKey: 'apps.commandPrompt',
    icons: twoIcons(CommandPromptIcon, CommandPromptSmallIcon),
    opens: ['bat', 'cmd'],
    multiInstance: true,
    defaultWindowSize: { width: 669, height: 338 },
    load: () => import('./CommandPrompt/main').then((module) => module.CommandPromptApp),
  }),
  defineApp<InternetExplorerLaunchArgs>({
    id: 'iexplore.exe',
    executables: ['iexplore.exe'],
    nameKey: 'apps.internetExplorer',
    icons: { large: InternetExplorerIcon48, medium: InternetExplorerIcon32, small: InternetExplorerIcon32, xsmall: InternetExplorerIcon16 },
    desktop: [{ id: 'internet-explorer' }],
    opens: ['htm', 'html', 'url'],
    multiInstance: true,
    defaultWindowSize: { width: 760, height: 540 },
    load: () => import('./InternetExplorer/main').then((module) => module.InternetExplorerApp),
  }),
  defineApp({
    id: 'inetcpl.cpl',
    executables: ['inetcpl.cpl'],
    nameKey: 'apps.internetOptions',
    icons: sameIcon(InternetExplorerIcon32),
    multiInstance: false,
    defaultWindowSize: { width: 456, height: 430 },
    load: () => import('./InternetOptions/main').then((module) => module.InternetOptionsApp),
  }),
  defineApp<MediaPlayerLaunchArgs>({
    id: 'wmplayer.exe',
    executables: ['wmplayer.exe'],
    nameKey: 'apps.mediaPlayer',
    icons: { large: MediaPlayerIcon48, medium: MediaPlayerIcon32, small: MediaPlayerIcon32, xsmall: MediaPlayerIcon16 },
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
    id: 'notepad.exe',
    executables: ['notepad.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.notepad',
    icons: {
      large: NotepadIcon32,
      medium: NotepadIcon32,
      small: NotepadIcon16,
      xsmall: NotepadIcon16,
    },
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
    icons: { large: WordPadIcon32, medium: WordPadIcon32, small: WordPadIcon32, xsmall: WordPadIcon16 },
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
    icons: { large: ExplorerIcon48, medium: ExplorerIcon32, small: ExplorerIcon24, xsmall: SystemIcon16 },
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
  defineApp({
    id: 'sysdm.cpl',
    executables: ['sysdm.cpl'],
    nameKey: 'apps.system',
    icons: { large: ExplorerIcon48, medium: ExplorerIcon32, small: ExplorerIcon24, xsmall: SystemIcon16 },
    multiInstance: false,
    defaultWindowSize: { width: 410, height: 430 },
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
    defaultWindowSize: { width: 367, height: 450 },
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
    icons: sameIcon(SecurityIcon),
    multiInstance: false,
    defaultWindowSize: { width: 420, height: 460 },
    load: () => import('./Panels/main').then((module) => module.FirewallApp),
  }),
  defineApp({
    id: 'wuaucpl.cpl',
    executables: ['wuaucpl.cpl'],
    nameKey: 'apps.automaticUpdates',
    icons: sameIcon(WindowsUpdateIcon),
    multiInstance: false,
    defaultWindowSize: { width: 430, height: 430 },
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
    icons: twoIcons(SystemInformationIcon, SystemInformationSmallIcon),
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
    defaultWindowSize: { width: 390, height: 470 },
    load: () => import('./SystemTools/main').then((module) => module.DiskCleanupApp),
  }),
  defineApp({
    id: 'sndvol32.exe',
    executables: ['sndvol32.exe'],
    programFolder: 'entertainment',
    nameKey: 'apps.volumeControl',
    icons: twoIcons(VolumeMixerIcon, VolumeMixerSmallIcon),
    multiInstance: false,
    defaultWindowSize: { width: 561, height: 300 },
    load: () => import('./SystemTools/main').then((module) => module.VolumeMixerApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'sndrec32.exe',
    executables: ['sndrec32.exe'],
    programFolder: 'entertainment',
    nameKey: 'apps.soundRecorder',
    icons: twoIcons(SoundRecorderIcon, SoundRecorderSmallIcon),
    multiInstance: false,
    defaultWindowSize: { width: 276, height: 159 },
    load: () => import('./SystemTools/main').then((module) => module.SoundRecorderApp),
  }),
  defineApp({
    id: 'regedit.exe',
    executables: ['regedit.exe', 'regedt32.exe'],
    nameKey: 'apps.registryEditor',
    icons: sameIcon(RegistryEditorIcon),
    multiInstance: false,
    defaultWindowSize: { width: 660, height: 430 },
    load: () => import('./SystemTools/main').then((module) => module.RegistryEditorApp),
  }),
  defineApp<MailLaunchArgs>({
    id: 'msimn.exe',
    executables: ['msimn.exe'],
    nameKey: 'apps.outlookExpress',
    icons: { large: OutlookIcon48, medium: OutlookIcon32, small: OutlookIcon32, xsmall: OutlookIcon16 },
    multiInstance: false,
    defaultWindowSize: { width: 780, height: 540 },
    load: () => import('./Mail/main').then((module) => module.OutlookExpressApp),
  }),
  defineApp({
    id: 'wab.exe',
    executables: ['wab.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.addressBook',
    icons: twoIcons(AddressBookIcon32, AddressBookIcon16),
    multiInstance: false,
    defaultWindowSize: { width: 690, height: 375 },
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
    icons: sameIcon(ActivationIcon16),
    multiInstance: false,
    defaultWindowSize: { width: 500, height: 360 },
    load: () => import('./Welcome/main').then((module) => module.ActivationApp),
  }),
  defineApp({
    id: 'tourstart.exe',
    executables: ['tourstart.exe'],
    programFolder: 'accessories',
    nameKey: 'apps.tour',
    icons: sameIcon(TourIcon32),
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
  defineApp({
    id: 'eventvwr.msc',
    executables: ['eventvwr.msc', 'eventvwr.exe'],
    nameKey: 'apps.eventViewer',
    icons: sameIcon(EventViewerIcon),
    multiInstance: false,
    defaultWindowSize: { width: 740, height: 430 },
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
    icons: { large: MovieMakerIcon48, medium: MovieMakerIcon32, small: MovieMakerIcon32, xsmall: MovieMakerIcon16 },
    opens: ['mswmm'],
    multiInstance: true,
    defaultWindowSize: { width: 800, height: 560 },
    load: () => import('./MovieMaker/main').then((module) => module.MovieMakerApp),
  }),
  defineApp<DocumentLaunchArgs>({
    id: 'mplayer2.exe',
    executables: ['mplayer2.exe'],
    nameKey: 'apps.moviePlayer',
    icons: { large: MediaPlayerIcon48, medium: MediaPlayerIcon32, small: MediaPlayerIcon32, xsmall: MediaPlayerIcon16 },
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
    icons: twoIcons(HeartsIcon32, HeartsIcon16),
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
    icons: twoIcons(ReversiIcon32, ReversiIcon16),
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
    icons: twoIcons(CheckersIcon32, CheckersIcon16),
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
    icons: {
      large: MinesweeperIcon32,
      medium: MinesweeperIcon32,
      small: MinesweeperIcon32,
      xsmall: MinesweeperIcon16,
    },
    multiInstance: false,
    desktop: [{ id: 'minesweeper' }],
    load: () => import('./Minesweeper/main').then((module) => module.MinesweeperApp),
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
