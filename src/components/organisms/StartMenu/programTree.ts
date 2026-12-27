/**
 * « Tous les programmes » : les entrées de Windows, puis ce que le disque range
 * à côté d'elles. Une entrée de Windows n'a de fichier `.lnk` qu'au premier clic
 * droit (`writeProgramFiles`) : elle se copie, se renomme et se supprime alors
 * comme n'importe quel raccourci.
 */
import i18n from 'i18next';

import type { AddRemoveLaunchArgs } from '@/apps/AddRemovePrograms/components/MainWindow';
import { entryToItem } from '@/apps/Explorer/items';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openPath } from '@/apps/openPath';
import { START_MENU_PROGRAMS } from '@/apps/Programs/setup/folders';
import { ACCESSORY_FOLDERS, AppDefinition, getAppById, getProgramShortcuts, ProgramFolder } from '@/apps/registry';
import { WEB_SITES } from '@/common/constants/webSites';
import { childPath, extensionOf, FsDirEntry, getParentPath, useFsStore } from '@/common/fs';
import { fileDisplayName } from '@/apps/Explorer/model';
import { useAppsStore } from '@/common/stores/appsStore';
import { isInstalled } from '@/common/stores/componentsStore';
import { useStartMenuItemsStore } from '@/common/stores/startMenuItemsStore';

import WindowsActivationIcon from '@/assets/icons/activation.svg';
import DefaultProgramsIcon from '@/assets/icons/default-programs.svg';
import HomeComputersIcon from '@/assets/icons/home-computers.svg';
import IEIcon from '@/assets/icons/internet-explorer.svg';
import MediaPlayerLargeIcon from '@/assets/icons/media-player-setup.svg';
import MediaPlayerIcon from '@/assets/icons/media-player.svg';
import MessengerIcon from '@/assets/icons/messenger.svg';
import MovieMakerIcon from '@/assets/icons/movie-maker.svg';
import MSNIcon from '@/assets/icons/msn.svg';
import OEIcon from '@/assets/icons/outlook-express.svg';
import ProgramFolderIcon from '@/assets/icons/program-folder.svg';
import TourIcon from '@/assets/icons/tour.svg';
import WindowsCatalogIcon from '@/assets/icons/windows-catalog.svg';
import WindowsUpdateIcon from '@/assets/icons/windows-update.svg';

export interface ProgramNode {
  /** Nom stable d'une entrée de Windows, ou chemin d'un raccourci. */
  id: string;
  label: string;
  icon: string;
  /** Icône de la colonne de gauche. */
  largeIcon: string;
  /** Raccourci ou dossier du disque ; `null` tant qu'il n'est pas écrit. */
  path: string | null;
  /** Ce que vise le raccourci ; vide pour un dossier. */
  target: string;
  isDisabled?: boolean;
  open: () => void;
  children?: ProgramNode[];
}

/** Une entrée de Windows, avant de savoir ce que le disque en dit. */
interface Builtin extends Omit<ProgramNode, 'path' | 'children'> {
  children?: Builtin[];
}

export const START_MENU = getParentPath(START_MENU_PROGRAMS) ?? START_MENU_PROGRAMS;

const SYSTEM32 = 'C:\\WINDOWS\\system32';
const PROGRAM_FILES = 'C:\\Program Files';
/** Programmes rangés ailleurs que dans `system32`. */
const PROGRAM_PATHS: Record<string, string> = {
  'bckgzm.exe': `${PROGRAM_FILES}\\MSN Gaming Zone\\Windows\\bckgzm.exe`,
  'explorer.exe': 'C:\\WINDOWS\\explorer.exe',
  'grostemps.exe': `${PROGRAM_FILES}\\Windows NT\\Pinball\\pinball.exe`,
  'iexplore.exe': `${PROGRAM_FILES}\\Internet Explorer\\iexplore.exe`,
  'moviemk.exe': `${PROGRAM_FILES}\\Movie Maker\\moviemk.exe`,
  'msimn.exe': `${PROGRAM_FILES}\\Outlook Express\\msimn.exe`,
  'msinfo32.exe': `${PROGRAM_FILES}\\Common Files\\Microsoft Shared\\MSInfo\\msinfo32.exe`,
  'msmsgs.exe': `${PROGRAM_FILES}\\Messenger\\msmsgs.exe`,
  'msoobe.exe': `${SYSTEM32}\\oobe\\msoobe.exe`,
  'rstrui.exe': `${SYSTEM32}\\Restore\\rstrui.exe`,
  'shvlzm.exe': `${PROGRAM_FILES}\\MSN Gaming Zone\\Windows\\shvlzm.exe`,
  'wab.exe': `${PROGRAM_FILES}\\Outlook Express\\wab.exe`,
  'wmplayer.exe': `${PROGRAM_FILES}\\Windows Media Player\\wmplayer.exe`,
  'wordpad.exe': `${PROGRAM_FILES}\\Windows NT\\Accessoires\\wordpad.exe`,
};
export const programPath = (appId: string): string => PROGRAM_PATHS[appId] ?? childPath(SYSTEM32, appId);

const LARGE_ICONS: Record<string, string> = { 'wmplayer.exe': MediaPlayerLargeIcon, 'tourstart.exe': TourIcon };

const program = (app: AppDefinition, icon: string = app.icons.xsmall): Builtin => ({
  id: app.id,
  label: i18n.t(app.nameKey),
  icon,
  largeIcon: LARGE_ICONS[app.id] ?? app.icons.medium,
  target: programPath(app.id),
  isDisabled: !isInstalled(app.id),
  open: () => void useAppsStore.getState().launchApp(app.id),
});

const webSite = (id: string, label: string, icon: string, url: string): Builtin => ({
  id,
  label,
  icon,
  largeIcon: icon,
  target: url,
  isDisabled: !isInstalled('iexplore.exe'),
  open: () => void openPath(url),
});

const folder = (id: ProgramFolder): Builtin => ({
  id,
  label: i18n.t(`common:startMenu.${id}`),
  icon: ProgramFolderIcon,
  largeIcon: ProgramFolderIcon,
  target: '',
  open: () => undefined,
  children: [
    ...(id === 'accessories' ? ACCESSORY_FOLDERS.map(folder) : []),
    ...getProgramShortcuts(id)
      .filter(({ appId }) => isInstalled(appId))
      .flatMap(({ appId }) => getAppById(appId) ?? [])
      .map((app) => program(app)),
  ],
});

export const openDefaultPrograms = (): void =>
  void useAppsStore.getState().launchApp('appwiz.cpl', { pane: 'defaults' } satisfies AddRemoveLaunchArgs);

/** Au-dessus du trait : ce qui est rangé dans « Menu Démarrer » même. */
const menuBuiltins = (): Builtin[] => [
  {
    id: 'msoobe.exe',
    label: i18n.t('common:startMenu.activation'),
    icon: WindowsActivationIcon,
    largeIcon: WindowsActivationIcon,
    target: programPath('msoobe.exe'),
    open: () => void useAppsStore.getState().launchApp('msoobe.exe'),
  },
  webSite('catalog', i18n.t('common:startMenu.catalog'), WindowsCatalogIcon, WEB_SITES.catalog),
  {
    id: 'defaults',
    label: i18n.t('common:startMenu.defaultPrograms'),
    icon: DefaultProgramsIcon,
    largeIcon: DefaultProgramsIcon,
    target: programPath('appwiz.cpl'),
    open: openDefaultPrograms,
  },
  webSite('windows-update', 'Windows Update', WindowsUpdateIcon, WEB_SITES.windowsUpdate),
];

const folderBuiltins = (): Builtin[] => [folder('accessories'), folder('games')];

const TOP_PROGRAMS: [string, string][] = [['iexplore.exe', IEIcon], ['wmplayer.exe', MediaPlayerIcon], ['msimn.exe', OEIcon], ['msmsgs.exe', MessengerIcon]];

const programBuiltins = (): Builtin[] => {
  const top = ([id, icon]: [string, string]): Builtin[] => {
    const app = getAppById(id);
    return app ? [program(app, icon)] : [];
  };
  return [
    ...TOP_PROGRAMS.flatMap(top),
    webSite('msn', 'MSN', MSNIcon, WEB_SITES.msn),
    ...top(['moviemk.exe', MovieMakerIcon]),
    ...(isInstalled('homepcs.exe') ? top(['homepcs.exe', HomeComputersIcon]) : []),
  ];
};

const files = (): Record<string, string> => useStartMenuItemsStore.getState().settings.files;

/** Là où est, ou serait, le fichier d'une entrée. */
const pathOf = ({ id, label, children }: Builtin, dir: string): string =>
  files()[id] ?? childPath(dir, `${label.replace(/[\\/:*?"<>|]/g, '')}${children ? '' : '.lnk'}`);

const isGone = ({ id }: Builtin): boolean => id in files() && !useFsStore.getState().exists(files()[id]);

/** Range un menu dans l'ordre choisi ; ce qui n'y figure pas vient après. */
const inOrder = (nodes: ProgramNode[], menu: string): ProgramNode[] => {
  const order = useStartMenuItemsStore.getState().settings.order[menu];
  if (!order) return nodes;
  const rank = ({ id }: ProgramNode) => (order.includes(id) ? order.indexOf(id) : order.length);
  return [...nodes].sort((a, b) => rank(a) - rank(b));
};

const fromDisk = (entry: FsDirEntry): ProgramNode => {
  if (entry.type === 'folder') {
    return {
      id: entry.path,
      label: entryToItem(entry).label,
      icon: ProgramFolderIcon,
      largeIcon: ProgramFolderIcon,
      path: entry.path,
      target: '',
      open: () => undefined,
      children: inOrder(readFolder(entry.path, []), entry.path),
    };
  }
  const { icons } = entryToItem(entry);
  return {
    id: entry.path,
    label: fileDisplayName(entry.name),
    icon: icons[16],
    largeIcon: icons[32],
    path: entry.path,
    target: extensionOf(entry.name) === 'lnk' ? useFsStore.getState().readFile(entry.path) : entry.path,
    open: () => void openPath(entry.path),
  };
};

/** Contenu d'un dossier du disque, sans les fichiers des entrées de Windows. */
const readFolder = (dir: string, claimed: string[]): ProgramNode[] => {
  const fs = useFsStore.getState();
  if (fs.stat(dir)?.type !== 'folder') return [];
  // Ceux d'un composant retiré restent sur le disque, sans se montrer.
  const taken = [...claimed, ...Object.values(files()).map((path) => path.toLowerCase())];
  return fs
    .readDir(dir)
    .filter(({ path, hidden }) => !hidden && !taken.includes(path.toLowerCase()))
    .map(fromDisk);
};

const claims = (builtins: Builtin[], dir: string): string[] => builtins.map((builtin) => pathOf(builtin, dir).toLowerCase());

const resolve = (builtin: Builtin, dir: string): ProgramNode => {
  const path = pathOf(builtin, dir);
  const { children, ...entry } = builtin;
  return {
    ...entry,
    path: useFsStore.getState().exists(path) ? path : null,
    children: children && inOrder(
      [...children.filter((child) => !isGone(child)).map((child) => resolve(child, path)), ...readFolder(path, claims(children, path))],
      builtin.id
    ),
  };
};

/** Les deux menus de « Tous les programmes », de part et d'autre du trait. */
export const readPrograms = (): { menu: ProgramNode[]; programs: ProgramNode[] } => {
  const [top, folders, programs] = [menuBuiltins(), folderBuiltins(), programBuiltins()];
  const present = (builtins: Builtin[], dir: string) => builtins.filter((builtin) => !isGone(builtin)).map((builtin) => resolve(builtin, dir));
  const fs = useFsStore.getState();
  const startup = fs.stat(SPECIAL_PATHS.startup);
  const claimed = [...claims([...folders, ...programs], START_MENU_PROGRAMS), SPECIAL_PATHS.startup.toLowerCase()];
  return {
    menu: inOrder([...present(top, START_MENU), ...readFolder(START_MENU, [...claims(top, START_MENU), START_MENU_PROGRAMS.toLowerCase()])], 'menu'),
    programs: inOrder(
      [
        ...present(folders, START_MENU_PROGRAMS),
        ...(startup ? [fromDisk(startup)] : []),
        ...readFolder(START_MENU_PROGRAMS, claimed),
        ...present(programs, START_MENU_PROGRAMS),
      ],
      'programs'
    ),
  };
};

export const findProgram = (nodes: ProgramNode[], id: string): ProgramNode | undefined => {
  for (const node of nodes) {
    const found = node.id === id ? node : findProgram(node.children ?? [], id);
    if (found) return found;
  }
  return undefined;
};

/** Écrit sur le disque les raccourcis des entrées de Windows qui n'en ont pas encore. */
export const writeProgramFiles = (): void => {
  const fs = useFsStore.getState();
  const written = { ...files() };
  const write = (builtins: Builtin[], dir: string): void => {
    for (const builtin of builtins) {
      const path = pathOf(builtin, dir);
      if (!(builtin.id in written)) {
        if (!fs.exists(path)) {
          if (builtin.children) fs.mkdir(path, { recursive: true });
          else fs.writeFile(path, builtin.target);
        }
        written[builtin.id] = path;
      }
      if (builtin.children && fs.exists(path)) write(builtin.children, path);
    }
  };
  try {
    write(menuBuiltins(), START_MENU);
    write([...folderBuiltins(), ...programBuiltins()], START_MENU_PROGRAMS);
  } catch {
    // Disque plein ou protégé : les commandes qui demandent un fichier manqueront.
  }
  if (Object.keys(written).length > Object.keys(files()).length) useStartMenuItemsStore.getState().change({ files: written });
};
