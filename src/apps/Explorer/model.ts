/**
 * Modèle métier de l'Explorateur de fichiers (pur, sans dépendance UI/stores).
 *
 * On y définit :
 *  - la notion d'« emplacement » (Poste de travail / dossier / Corbeille) ;
 *  - les lecteurs virtuels du Poste de travail ;
 *  - la résolution d'icône, de libellé de type et de nom affiché d'un élément ;
 *  - le formatage XP des tailles (Ko) et des dates (JJ/MM/AAAA HH:MM).
 *
 * Les textes viennent des catalogues `Explorer` et `common`, dans la langue
 * de l'utilisateur ; les chemins du disque, eux, ne changent pas.
 */
import i18n from 'i18next';
import { SYSTEM_ICONS, systemPlaceName } from './systemFolders';
import { extensionOf, fileKind, getBaseName, getParentPath, isNetworkPath, isPressed, isRoot, mediumIn, NETWORK_DRIVES, normalizePath, occupiedBytes, ROOT_PATH, splitPath, useFsStore } from '@/common/fs';
import type { DriveLetter, FolderTemplate, FsDirEntry, FsMedium, FsNodeType, NetworkLetter } from '@/common/fs';
import { findHost } from '@/common/network/hosts';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { programForExtension } from '@/common/stores/installedProgramsStore';
import { programAt } from '@/apps/Programs/exe/programFile';
import { FOLDER_ICON_CHOICES } from './folderIcons';
import { COMPUTER, CONTROL_PANEL, NETWORK_PLACES, SPECIAL_PATHS, TRASH, WORKGROUP } from './locations';
import type { Location } from './locations';

// Types et constantes d'emplacement : définis dans `locations.ts` (module sans
// dépendance, utilisable par le registre des applications) et réexportés ici.
export { COMPUTER, CONTROL_PANEL, NETWORK_PLACES, SPECIAL_PATHS, TRASH, WORKGROUP };
export type { Location };

const text = (key: string, values?: Record<string, unknown>): string => i18n.t(`Explorer:${key}`, values);
const language = (): string => i18n.language ?? 'fr';

// --- Icônes multi-tailles (16/24/32/48) ------------------------------------
// Chaque entité expose un jeu d'icônes ; les vues choisissent la taille adaptée
// (16 pour Détails/Liste/arborescence, 32 pour Icônes, 48 pour Mosaïques/Miniatures).
import { findAppByExecutable } from '@/apps/registry';
import CommandFile from '@/assets/icons/cmd.svg';
import FontsFolder from '@/assets/icons/fonts.svg';
import BlankFile from '@/assets/icons/file-blank.svg';
import MovieFile from '@/assets/icons/media-player.svg';
import MovieProject from '@/assets/icons/movie-project.svg';
import OpenFolder from '@/assets/icons/folder-open.png';
import ImageFile from '@/assets/icons/image-file.svg';
import ProgramFile from '@/assets/icons/program.svg';
import SystemFile from '@/assets/icons/system-file.svg';
import ThemeFile from '@/assets/icons/display.svg';
import HtmlFile from '@/assets/icons/html-file.svg';
import AudioFile from '@/assets/icons/audio-file.svg';
import RichText from '@/assets/icons/wordpad.svg';
import MyDocs from '@/assets/icons/my-documents.svg';
import MyDocs24 from '@/assets/icons/documents-menu.svg';
import Computer from '@/assets/icons/my-computer.svg';
import Folder from '@/assets/icons/folder.svg';
import MyPictures from '@/assets/icons/my-pictures.svg';
import Music from '@/assets/icons/my-music.svg';
import Favoris from '@/assets/icons/favorites.svg';
import LocalDisk from '@/assets/icons/local-disk.svg';
import NetworkDrive from '@/assets/icons/network-drive.svg';
import NetworkDriveOff from '@/assets/icons/network-drive-off.svg';
import NetworkFolder from '@/assets/icons/network-folder.svg';
import Floppy from '@/assets/icons/floppy-drive.svg';
import Cd from '@/assets/icons/cd-drive.svg';
import CdAudio from '@/assets/icons/cd-audio.svg';
import CdRom from '@/assets/icons/cd-rom.svg';
import CdR from '@/assets/icons/cd-r.svg';
import CdRw from '@/assets/icons/cd-rw.svg';
import RemovableDrive from '@/assets/icons/removable-drive.svg';
import CompressedFolder from '@/assets/icons/compressed-folder.svg';
import DesktopPlace from '@/assets/icons/desktop-place.svg';
import Recycle from '@/assets/icons/recycle-bin.svg';
import ControlPanel from '@/assets/icons/control-panel.svg';
import NetworkPlaces from '@/assets/icons/network-places.svg';
import SearchResults from '@/assets/icons/search-results.svg';
import SharedFolder from '@/assets/icons/shared-folder.svg';
import FileText from '@/assets/icons/text-document.svg';

/** Jeu d'icônes d'une entité, indexé par taille (px). */
export interface IconSet {
  16: string;
  24: string;
  32: string;
  48: string;
}

const iconSet = (s16: string, s24: string, s32: string, s48: string): IconSet => ({
  16: s16,
  24: s24,
  32: s32,
  48: s48,
});
/** Réplique une icône unique sur toutes les tailles (mise à l'échelle CSS). */
const uniform = (src: string): IconSet => iconSet(src, src, src, src);

export type IconSize = 16 | 24 | 32 | 48;

/** Choisit dans un jeu l'icône de la taille demandée. */
export const pickIcon = (set: IconSet, size: IconSize): string => set[size];

// Jeux d'icônes.
export const COMPUTER_ICONS = uniform(Computer);
export const FOLDER_ICONS = uniform(Folder);
export const PICS_ICONS = uniform(MyPictures);
export const MUSIC_ICONS = uniform(Music);
export const SHARED_ICONS = uniform(SharedFolder);
export const FAVORIS_ICONS = uniform(Favoris);
export const MYDOCS_ICONS = iconSet(MyDocs, MyDocs24, MyDocs, MyDocs);
export const FILE_TEXT_ICONS = uniform(FileText);
export const FILE_GENERIC_ICONS = uniform(BlankFile);
export const HTML_ICONS = uniform(HtmlFile);
const AUDIO_ICONS = uniform(AudioFile);
const RICH_TEXT_ICONS = uniform(RichText);
export const LOCALDISK_ICONS = uniform(LocalDisk);
export const FLOPPY_ICONS = uniform(Floppy);
export const CD_ICONS = uniform(Cd);
export const RECYCLE_ICONS = uniform(Recycle);
export const COMPRESSED_ICONS = uniform(CompressedFolder);
const SEARCH_RESULTS_ICONS = uniform(SearchResults);
export const CONTROL_PANEL_ICONS = uniform(ControlPanel);

// Icônes uniques (16px) pour le volet des tâches / l'arborescence / les dialogues.
export const MyComputerIcon = Computer;
export const SharedFolderIcon = SharedFolder;
export const FolderIcon = Folder;
export const OpenFolderIcon = OpenFolder;
export const MyDocumentsIcon = MyDocs;
export const DesktopFolderIcon = DesktopPlace;
export const RecycleIcon = Recycle;
export const ControlPanelIcon = ControlPanel;
export const NetworkPlacesIcon = NetworkPlaces;
export const FileTextIcon = FileText;
export const LocalDiskIcon = LocalDisk;
export const FloppyIcon = Floppy;
export const CdDriveIcon = Cd;

// ---------------------------------------------------------------------------
// Emplacements
// ---------------------------------------------------------------------------

export const folderLocation = (path: string): Location => ({ kind: 'folder', path: normalizePath(path) });

/** Deux emplacements sont-ils identiques ? */
export const sameLocation = (a: Location, b: Location): boolean => {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'folder' && b.kind === 'folder') return a.path === b.path;
  if (a.kind === 'control' && b.kind === 'control') return a.category === b.category;
  if (a.kind === 'system' && b.kind === 'system') return a.place === b.place;
  if (a.kind === 'host' && b.kind === 'host') return a.name === b.name;
  if (a.kind === 'search' && b.kind === 'search') return JSON.stringify(a.query) === JSON.stringify(b.query);
  return true;
};

/** Dossiers que le bureau, le menu Démarrer et l'Explorateur supposent présents. */
const SYSTEM_FOLDERS = [
  ...Object.values(SPECIAL_PATHS),
  'C:\\Documents and Settings',
  'C:\\Documents and Settings\\Utilisateur',
  'C:\\Program Files',
  'C:\\WINDOWS',
  'C:\\WINDOWS\\system32',
].map((path) => path.toLowerCase());

/** Dossier protégé : le renommer ou le supprimer casserait les raccourcis. */
export const isSystemFolder = (path: string): boolean =>
  SYSTEM_FOLDERS.includes(normalizePath(path).toLowerCase());

/** Un lecteur, un dossier de Windows, un CD gravé ou un dossier compressé gardent leur apparence. */
export const canCustomize = (path: string): boolean =>
  !isDriveRoot(path) && !isSystemFolder(path) && !isArchive(path) && /^[ace]:/i.test(path);

/** Apparence choisie dans l'onglet « Personnaliser » ; `undefined` pour un dossier ordinaire. */
export const folderLook = (path: string) => {
  const node = useFsStore.getState().node(path);
  return node?.type === 'folder' ? node.look : undefined;
};

/** Modèle d'un dossier : celui qu'on lui a donné, ou celui de son emplacement. */
export const folderTemplate = (path: string): FolderTemplate => {
  const chosen = folderLook(path)?.template;
  if (chosen) return chosen;
  const normalized = normalizePath(path).toLowerCase();
  if (normalized === SPECIAL_PATHS.myPictures.toLowerCase()) return 'pictures';
  if (normalized === SPECIAL_PATHS.myMusic.toLowerCase()) return 'music';
  return useFsStore.getState().media.some((medium) => medium.isInserted && medium.kind === 'audio') && normalized === 'd:\\' ? 'musicAlbum' : 'documents';
};

/** Un dossier « images » (vue Miniatures + tâches « Gestion des images » par défaut). */
export const isPictureFolder = (path: string): boolean => ['pictures', 'photoAlbum'].includes(folderTemplate(path));

/** Un dossier « musique ». */
export const isMusicFolder = (path: string): boolean => folderTemplate(path).startsWith('music');

// ---------------------------------------------------------------------------
// Lecteurs virtuels du Poste de travail
// ---------------------------------------------------------------------------

export type DriveGroup = 'hdd' | 'removable' | 'network';

export interface VirtualDrive {
  id: string;
  /** Clé du libellé affiché, ex. « Disque local (C:) ». */
  labelKey: string;
  icon: string;
  icons: IconSet;
  group: DriveGroup;
  /** Disque inséré. */
  medium?: FsMedium;
  /** Lecteur réseau : le dossier partagé qu'il désigne. */
  target?: string;
  /** Nom de volume. */
  volume?: string;
  /** Emplacement ouvert au double-clic (null = lecteur non prêt). */
  location: Location | null;
  /** Clé du libellé de type (colonne Type / volet Détails). */
  typeKey: string;
  /** Capacité totale simulée (octets), pour le volet Détails. */
  totalBytes?: number;
  /** Espace libre simulé (octets). */
  freeBytes?: number;
}

/** Lecteurs du PC, vides : ce qu'ils contiennent vient de `drives()`. */
export const VIRTUAL_DRIVES: VirtualDrive[] = [
  {
    id: 'C',
    labelKey: 'drive.C',
    icon: LocalDiskIcon,
    icons: LOCALDISK_ICONS,
    group: 'hdd',
    location: folderLocation(ROOT_PATH),
    typeKey: 'drive.localDisk',
    totalBytes: 40 * 1024 ** 3, // 40 Go
    freeBytes: 27 * 1024 ** 3,
  },
  {
    id: 'A',
    labelKey: 'drive.A',
    icon: FloppyIcon,
    icons: FLOPPY_ICONS,
    group: 'removable',
    location: null,
    typeKey: 'drive.floppy',
  },
  {
    id: 'D',
    labelKey: 'drive.D',
    icon: CdDriveIcon,
    icons: CD_ICONS,
    group: 'removable',
    location: null,
    typeKey: 'drive.cd',
  },
  {
    id: 'E',
    labelKey: 'drive.E',
    icon: RemovableDrive,
    icons: uniform(RemovableDrive),
    group: 'removable',
    location: null,
    typeKey: 'drive.removable',
  },
];

/** Un CD change l'icône de son lecteur. */
const DISC_ICONS: Partial<Record<FsMedium['kind'], string>> = { audio: CdAudio, system: CdRom, drivers: CdRom, cdr: CdR, cdrw: CdRw };

/** `A` → `A:`. */
export const letterOf = ({ id }: Pick<VirtualDrive, 'id'>): DriveLetter => `${id}:` as DriveLetter;
export const networkLetterOf = ({ id }: Pick<VirtualDrive, 'id'>): NetworkLetter => `${id}:` as NetworkLetter;

/** Dossier partagé qui porte un chemin du réseau : son nom, puis son ordinateur. */
export const shareOf = (path: string): { host: string; share: string } => {
  const [host, share] = splitPath(path).drive.slice(2).split('\\');
  return { host, share };
};

/** Lettres données à des dossiers partagés ; l'icône est barrée si l'ordinateur ne répond pas. */
const networkDrives = (): VirtualDrive[] => {
  const { network, exists } = useFsStore.getState();
  return NETWORK_DRIVES.flatMap((letter): VirtualDrive[] => {
    const target = network.drives[letter];
    if (!target) return [];
    const isReady = exists(`${letter}\\`);
    const icon = isReady ? NetworkDrive : NetworkDriveOff;
    return [{
      id: letter[0],
      labelKey: '',
      icon,
      icons: uniform(icon),
      group: 'network',
      target,
      location: isReady ? folderLocation(`${letter}\\`) : null,
      typeKey: isReady ? 'drive.network' : 'drive.networkOff',
      ...(isReady && { totalBytes: VIRTUAL_DRIVES[0].totalBytes, freeBytes: VIRTUAL_DRIVES[0].freeBytes }),
    }];
  }).reverse();
};

export const mediumIcon = ({ kind }: FsMedium): string => DISC_ICONS[kind] ?? (kind === 'usb' ? RemovableDrive : Floppy);

/** Place que Windows prend sur le disque dur. */
const WINDOWS_BYTES = 1.4 * 1024 ** 3;

/** Les lecteurs tels qu'ils sont : disque inséré, nom de volume, espace libre. Une clé retirée n'a plus de lecteur. */
export const drives = (): VirtualDrive[] => {
  const { media, root, offline } = useFsStore.getState();
  const local = VIRTUAL_DRIVES.flatMap((drive): VirtualDrive[] => {
    const letter = letterOf(drive);
    if (offline.includes(letter)) return [];
    if (letter === 'C:') {
      const { capacity } = root;
      return [{ ...drive, volume: root.label, ...(capacity && { totalBytes: capacity, freeBytes: Math.max(0, capacity - WINDOWS_BYTES) }) }];
    }
    const medium = mediumIn(media, letter);
    if (!medium) return drive.id === 'E' ? [] : [drive];
    const used = medium.root ? occupiedBytes(medium.root) : 0;
    const icon = drive.id === 'D' ? mediumIcon(medium) : drive.icon;
    return [{
      ...drive,
      icon,
      icons: uniform(icon),
      medium,
      volume: medium.root?.label,
      location: medium.root && folderLocation(`${letter}\\`),
      totalBytes: medium.root ? (isPressed(medium) ? used : medium.capacity) : undefined,
      freeBytes: medium.root ? (isPressed(medium) ? 0 : medium.capacity - used) : undefined,
    }];
  });
  return [...local, ...networkDrives()];
};

/** Lecteur qui porte un chemin ; aucun pour un dossier désigné par son ordinateur. */
export const driveAt = (path: string): VirtualDrive | undefined => {
  if (isNetworkPath(path)) return undefined;
  const letter = splitPath(path).drive[0];
  return drives().find(({ id }) => id === letter) ?? VIRTUAL_DRIVES.find(({ id }) => id === letter);
};

/** Système de fichiers de C:, choisi à l'installation de Windows. */
export const systemFileSystem = (): string => useFsStore.getState().root.fileSystem ?? 'NTFS';

/** Système de fichiers d'un lecteur ; `RAW` s'il est vide ou jamais formaté. */
export const fileSystemOf = ({ id, medium, target }: VirtualDrive): string =>
  target ? 'NTFS' : id === 'C' ? systemFileSystem() : !medium?.root ? 'RAW' : id === 'D' ? 'CDFS' : 'FAT';

/** Le nom de volume remplace le nom du lecteur, sauf pour une disquette. */
export const driveLabel = (drive: VirtualDrive): string => {
  if (drive.target) {
    const { host, share } = shareOf(drive.target);
    // Au-delà du partage, c'est le nom du dossier qui parle.
    return `${text('network.driveOn', { share: getBaseName(drive.target) || share, host })} (${drive.id}:)`;
  }
  if (drive.medium?.kind === 'audio') return text('drive.audio');
  return drive.volume && drive.id !== 'A' ? `${drive.volume} (${drive.id}:)` : text(drive.labelKey);
};
export const driveTypeLabel = (drive: VirtualDrive): string => text(drive.typeKey);

/** Le chemin est-il la racine d'un lecteur ? */
export const isDriveRoot = isRoot;

// ---------------------------------------------------------------------------
// Résolution d'icône / type / nom affiché
// ---------------------------------------------------------------------------

/** Extensions qui ont un libellé de type à elles ; Windows sait donc les masquer. */
const KNOWN_TYPES: Record<string, string> = {
  txt: 'text',
  text: 'text',
  log: 'text',
  ini: 'configuration',
  inf: 'setup',
  doc: 'word',
  rtf: 'rtf',
  bmp: 'bitmap',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  gif: 'gif',
  png: 'png',
  mp3: 'mp3',
  mswmm: 'movieProject',
  wmv: 'movie',
  wav: 'wave',
  cda: 'cdTrack',
  mid: 'midi',
  exe: 'application',
  dll: 'library',
  cpl: 'controlPanel',
  htm: 'html',
  html: 'html',
  url: 'internetShortcut',
  zip: 'compressed',
  theme: 'theme',
  msstyles: 'visualStyle',
  lnk: 'shortcut',
};

/** Types que l'Explorateur ne masque jamais : leur extension compte. */
const ALWAYS_SHOWN = ['ini', 'inf', 'dll', 'cpl'];

/** Libellé de type d'un fichier d'après son extension (colonne Type). */
export const fileTypeLabel = (name: string): string => {
  const extension = extensionOf(name);
  if (extension === '') return text('type.file');
  const owned = programForExtension(extension)?.opens;
  if (owned) return owned.label[i18n.language.startsWith('en') ? 'en' : 'fr'];
  const known = KNOWN_TYPES[extension];
  return known ? text(`type.${known}`) : text('type.unknown', { extension: extension.toUpperCase() });
};

/** Libellé de type d'un dossier (racine d'un lecteur, ou dossier). */
export const folderTypeLabel = (path: string): string => {
  if (isNetworkPath(path) && isDriveRoot(path)) return text('type.folder');
  if (isDriveRoot(path)) return text(driveAt(path)?.typeKey ?? 'drive.localDisk');
  return text(isArchive(path) ? 'type.compressed' : 'type.folder');
};

/** Un dossier compressé est un dossier dont le nom finit par `.zip`. */
export const isArchive = (path: string): boolean => extensionOf(getBaseName(path)) === 'zip';

/** Nom montré pour un fichier : sans son extension si les options la masquent. */
export const fileDisplayName = (name: string): string => {
  const extension = extensionOf(name);
  // L'extension d'un raccourci ne se voit jamais, même sous le vrai Windows.
  const isHidden =
    extension === 'lnk' ||
    extension === 'url' ||
    (useFolderOptionsStore.getState().options.hideExtensions &&
      extension in KNOWN_TYPES &&
      !ALWAYS_SHOWN.includes(extension));
  return isHidden ? name.slice(0, -extension.length - 1) : name;
};

/** Extensions dont l'icône n'est pas celle de leur catégorie. */
const EXTENSION_ICONS: Record<string, IconSet> = {
  htm: HTML_ICONS,
  html: HTML_ICONS,
  url: HTML_ICONS,
  rtf: RICH_TEXT_ICONS,
  doc: RICH_TEXT_ICONS,
  ini: uniform(SystemFile),
  inf: uniform(SystemFile),
  sys: uniform(SystemFile),
  dll: uniform(SystemFile),
  bat: uniform(CommandFile),
  cmd: uniform(CommandFile),
  ttf: uniform(FontsFolder),
  mswmm: uniform(MovieProject),
  wmv: uniform(MovieFile),
  theme: uniform(ThemeFile),
  msstyles: uniform(ThemeFile),
};

/** Jeu d'icônes d'un fichier, d'après son nom ou son chemin ; un programme porte la sienne. */
export const fileIconSet = (path: string): IconSet => {
  const name = path.slice(path.lastIndexOf('\\') + 1);
  const byExtension = EXTENSION_ICONS[extensionOf(name)];
  if (byExtension) return byExtension;
  switch (fileKind(name)) {
    case 'text':
      return FILE_TEXT_ICONS;
    case 'image':
      return uniform(ImageFile);
    case 'audio':
      return AUDIO_ICONS;
    case 'program': {
      const program = path === name ? undefined : programAt(path);
      if (program !== undefined) return uniform(program?.icon ?? ProgramFile);
      const icons = findAppByExecutable(name)?.icons;
      return icons ? iconSet(icons.xsmall, icons.small, icons.medium, icons.large) : uniform(ProgramFile);
    }
    default: {
      const owner = programForExtension(extensionOf(name));
      const program = owner && programAt(owner.exe);
      return program ? uniform(program.icon) : FILE_GENERIC_ICONS;
    }
  }
};

/** Jeu d'icônes d'un dossier selon son chemin (dossiers spéciaux reconnus). */
export const folderIconSet = (path: string): IconSet => {
  const p = normalizePath(path).toLowerCase();
  if (p === SPECIAL_PATHS.myDocuments.toLowerCase()) return MYDOCS_ICONS;
  if (p === SPECIAL_PATHS.myPictures.toLowerCase()) return PICS_ICONS;
  if (p === SPECIAL_PATHS.desktop.toLowerCase()) return uniform(DesktopPlace);
  if (p === SPECIAL_PATHS.myMusic.toLowerCase()) return MUSIC_ICONS;
  if (p === SPECIAL_PATHS.favoris.toLowerCase()) return FAVORIS_ICONS;
  if (p === SPECIAL_PATHS.sharedDocuments.toLowerCase()) return SHARED_ICONS;
  if (isDriveRoot(p)) return isNetworkPath(p) ? uniform(NetworkFolder) : driveAt(p)?.icons ?? LOCALDISK_ICONS;
  if (isArchive(p)) return COMPRESSED_ICONS;
  const icon = folderLook(path)?.icon;
  if (icon && FOLDER_ICON_CHOICES[icon]) return uniform(FOLDER_ICON_CHOICES[icon]);
  return FOLDER_ICONS;
};

/** Jeu d'icônes d'une entrée (fichier ou sous-dossier). */
export const entryIconSet = (entry: Pick<FsDirEntry, 'name' | 'type' | 'path'>): IconSet =>
  entry.type === 'folder' ? folderIconSet(entry.path) : fileIconSet(entry.path || entry.name);

/** Icône 16px d'un dossier (arborescence, volet des tâches). */
export const folderIcon = (path: string): string => pickIcon(folderIconSet(path), 16);

/** Libellé de type d'une entrée. */
export const entryTypeLabel = (entry: Pick<FsDirEntry, 'name' | 'type' | 'path'>): string =>
  entry.type === 'folder' ? folderTypeLabel(entry.path) : fileTypeLabel(entry.name);

// ---------------------------------------------------------------------------
// Libellés d'emplacement
// ---------------------------------------------------------------------------

/** Dossiers spéciaux : leur nom suit la langue, pas leur chemin. */
const SPECIAL_NAMES: Record<string, string> = {
  [SPECIAL_PATHS.myDocuments]: 'myDocuments',
  [SPECIAL_PATHS.myPictures]: 'myPictures',
  [SPECIAL_PATHS.myMusic]: 'myMusic',
  [SPECIAL_PATHS.desktop]: 'desktop',
  [SPECIAL_PATHS.favoris]: 'favorites',
  [SPECIAL_PATHS.startup]: 'startup',
  [SPECIAL_PATHS.sharedDocuments]: 'sharedDocuments',
};

/** Nom affiché d'un dossier (dossiers spéciaux → nom convivial, racine → lecteur). */
export const folderDisplayName = (path: string): string => {
  const normalized = normalizePath(path);
  if (isDriveRoot(normalized)) {
    if (isNetworkPath(normalized)) return text('network.shareOn', shareOf(normalized));
    const drive = driveAt(normalized);
    return drive ? driveLabel(drive) : normalized;
  }
  const special = SPECIAL_NAMES[normalized];
  if (special) return i18n.t(`common:places.${special}`);
  const name = getBaseName(normalized);
  return isArchive(normalized) && useFolderOptionsStore.getState().options.hideExtensions ? name.slice(0, -'.zip'.length) : name;
};

/** « Le PC du salon (SALON) », ou le nom seul sans description. */
export const hostLabel = (name: string): string => {
  const description = findHost(name)?.description;
  return description ? `${description} (${name})` : name;
};

/** Nom affiché d'un emplacement (barre de titre, barre d'adresse, onglet…). */
export const locationTitle = (loc: Location): string => {
  switch (loc.kind) {
    case 'computer':
      return i18n.t('common:places.myComputer');
    case 'trash':
      return i18n.t('common:places.recycleBin');
    case 'control':
      return i18n.t(loc.category ? `Explorer:category.${loc.category}` : 'common:apps.controlPanel');
    case 'system':
      return systemPlaceName(loc.place);
    case 'host':
      return hostLabel(loc.name);
    case 'folder':
      return folderDisplayName(loc.path);
    case 'search':
      return text('search.results');
  }
};

/** Jeu d'icônes d'un emplacement. */
export const locationIconSet = (loc: Location): IconSet => {
  switch (loc.kind) {
    case 'computer':
    case 'host':
      return COMPUTER_ICONS;
    case 'trash':
      return RECYCLE_ICONS;
    case 'control':
      return CONTROL_PANEL_ICONS;
    case 'search':
      return SEARCH_RESULTS_ICONS;
    case 'system': {
      const icon = SYSTEM_ICONS[loc.place];
      return { 16: icon, 24: icon, 32: icon, 48: icon };
    }
    case 'folder':
      return folderIconSet(loc.path);
  }
};

/** Icône d'un emplacement à la taille voulue (16px par défaut : barre de titre/adresse). */
export const locationIcon = (loc: Location, size: IconSize = 16): string => pickIcon(locationIconSet(loc), size);

/** Emplacement parent (remonter d'un niveau), ou null si déjà à la racine. */
export const parentLocation = (loc: Location): Location | null => {
  switch (loc.kind) {
    case 'computer':
      return folderLocation(SPECIAL_PATHS.desktop);
    case 'search':
      return null;
    case 'trash':
      return COMPUTER; // la Corbeille « remonte » vers le Bureau/Poste de travail
    case 'control':
      return loc.category ? CONTROL_PANEL : COMPUTER;
    case 'system':
      return loc.place === 'workgroup' ? NETWORK_PLACES : loc.place === 'networkPlaces' ? COMPUTER : CONTROL_PANEL;
    case 'host':
      return WORKGROUP;
    case 'folder': {
      if (isDriveRoot(loc.path)) return isNetworkPath(loc.path) ? { kind: 'host', name: shareOf(loc.path).host } : COMPUTER; // C:\ remonte vers Poste de travail
      const parent = getParentPath(loc.path);
      return parent ? folderLocation(parent) : COMPUTER;
    }
  }
};

// ---------------------------------------------------------------------------
// Formatage XP
// ---------------------------------------------------------------------------

/** Taille façon XP : arrondi supérieur au Ko. Dossiers → ''. */
export const formatSize = (type: FsNodeType, bytes: number): string =>
  type === 'folder' ? '' : text('unit.kilobytes', { value: Math.ceil(bytes / 1024).toLocaleString(language()) });

/** Taille d'espace disque façon XP : « 27,0 Go », « 512 Mo »… */
export const formatDiskSize = (bytes: number): string => {
  const gigabytes = bytes / 1024 ** 3;
  if (gigabytes >= 1) {
    const value = gigabytes.toLocaleString(language(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return text('unit.gigabytes', { value });
  }
  if (bytes >= 1024 ** 2) {
    return text('unit.megabytes', { value: (bytes / 1024 ** 2).toLocaleString(language(), { maximumFractionDigits: 2 }) });
  }
  return bytes >= 1024 ? formatSize('file', bytes) : formatBytes(bytes);
};

export const formatBytes = (bytes: number): string =>
  text('unit.bytes', { count: bytes, value: bytes.toLocaleString(language()) });

/** Date et heure courtes : « 21/12/2026 14:05 », « 12/21/2026 2:05 PM ». */
export const formatDateTime = (epochMs: number): string => {
  const isEnglish = language().startsWith('en');
  const day = isEnglish ? 'numeric' : '2-digit';
  const date = new Intl.DateTimeFormat(language(), { year: 'numeric', month: day, day }).format(epochMs);
  const time = new Intl.DateTimeFormat(language(), { hour: day, minute: '2-digit' }).format(epochMs);
  return `${date} ${time}`;
};

/** Date et heure en toutes lettres, comme dans « Propriétés ». */
export const formatLongDateTime = (epochMs: number): string =>
  new Intl.DateTimeFormat(language(), { dateStyle: 'full', timeStyle: 'medium' }).format(epochMs);

/** Compteur d'objets façon barre d'état : « 3 objets » / « 1 objet ». */
export const objectCount = (count: number): string => text('status.objects', { count });

// ---------------------------------------------------------------------------
// Modes d'affichage
// ---------------------------------------------------------------------------

export type ViewMode = 'thumbnails' | 'tiles' | 'icons' | 'list' | 'details';

export const VIEW_MODES: ViewMode[] = ['thumbnails', 'tiles', 'icons', 'list', 'details'];

/** Vue par défaut d'un emplacement (Miniatures pour les dossiers d'images). Le modèle du dossier en décide. */
export const defaultViewMode = (loc: Location): ViewMode => {
  if (loc.kind === 'control' || (loc.kind === 'system' && loc.place === 'fonts')) return 'icons';
  if (loc.kind === 'search') return 'details';
  return loc.kind === 'folder' && isPictureFolder(loc.path) ? 'thumbnails' : 'tiles';
};
