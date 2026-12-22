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
import { DRIVE, ROOT_PATH, extensionOf, fileKind, getBaseName, getParentPath, normalizePath } from '@/common/fs';
import type { FsDirEntry, FsNodeType } from '@/common/fs';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { COMPUTER, CONTROL_PANEL, NETWORK_PLACES, SPECIAL_PATHS, TRASH } from './locations';
import type { Location } from './locations';

// Types et constantes d'emplacement : définis dans `locations.ts` (module sans
// dépendance, utilisable par le registre des applications) et réexportés ici.
export { COMPUTER, CONTROL_PANEL, NETWORK_PLACES, SPECIAL_PATHS, TRASH };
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
import MovieFile16 from '@/assets/program-icons/wmplayer.exe_14_IDR_MAINFRAME-8.png';
import MovieFile32 from '@/assets/program-icons/wmplayer.exe_14_IDR_MAINFRAME-7.png';
import MovieFile48 from '@/assets/program-icons/wmplayer.exe_14_IDR_MAINFRAME-6.png';
import MovieProject16 from '@/assets/program-icons/WMM2RES.dll_14_63098-8.png';
import MovieProject32 from '@/assets/program-icons/WMM2RES.dll_14_63098-7.png';
import MovieProject48 from '@/assets/program-icons/WMM2RES.dll_14_63098-6.png';
import OpenFolder from '@/assets/icons/folder-open.svg';
import ImageFile from '@/assets/icons/image-file.svg';
import ProgramFile from '@/assets/icons/program.svg';
import SystemFile from '@/assets/icons/system-file.svg';
import HtmlFile16 from '@/assets/program-icons/IEXPLORE.EXE_14_32529-8.png';
import HtmlFile32 from '@/assets/program-icons/IEXPLORE.EXE_14_32529-7.png';
import HtmlFile48 from '@/assets/program-icons/IEXPLORE.EXE_14_32529-6.png';
import AudioFile16 from '@/assets/program-icons/wmplayer.exe_14_120-8.png';
import AudioFile32 from '@/assets/program-icons/wmplayer.exe_14_120-7.png';
import AudioFile48 from '@/assets/program-icons/wmplayer.exe_14_120-6.png';
import RichText16 from '@/assets/program-icons/wordpad.exe_14_128-7.png';
import RichText32 from '@/assets/program-icons/wordpad.exe_14_128-6.png';
import MyDocs24 from '@/assets/windows-icons/mydocs.dll_14_100-10.png';
import Computer16 from '@/assets/windows-icons/mycomputer-16.png';
import Computer24 from '@/assets/windows-icons/mycomputer-24.png';
import Computer32 from '@/assets/windows-icons/mycomputer-32.png';
import Computer48 from '@/assets/windows-icons/mycomputer-48.png';
import Folder16 from '@/assets/windows-icons/folder-16.png';
import Folder24 from '@/assets/windows-icons/folder-24.png';
import Folder32 from '@/assets/windows-icons/folder-32.png';
import Folder48 from '@/assets/windows-icons/folder-48.png';
import Pics16 from '@/assets/windows-icons/folder-pics-16.png';
import Pics24 from '@/assets/windows-icons/folder-pics-24.png';
import Pics32 from '@/assets/windows-icons/folder-pics-32.png';
import Pics48 from '@/assets/windows-icons/folder-pics-48.png';
import Music16 from '@/assets/windows-icons/folder-music-16.png';
import Music24 from '@/assets/windows-icons/folder-music-24.png';
import Music32 from '@/assets/windows-icons/folder-music-32.png';
import Music48 from '@/assets/windows-icons/folder-music-48.png';
import Favoris16 from '@/assets/windows-icons/favoris-16.png';
import Favoris24 from '@/assets/windows-icons/favoris-24.png';
import Favoris32 from '@/assets/windows-icons/favoris-32.png';
import Favoris48 from '@/assets/windows-icons/favoris-48.png';
import MyDocs32 from '@/assets/windows-icons/shell32.dll_14_235-9.png';
import MyDocs48 from '@/assets/windows-icons/shell32.dll_14_235-8.png';
import LocalDisk48 from '@/assets/windows-icons/shell32.dll_14_9-6.png';
import Floppy48 from '@/assets/windows-icons/shell32.dll_14_7-6.png';
import Cd48 from '@/assets/windows-icons/shell32.dll_14_12-6.png';
import Desktop48 from '@/assets/windows-icons/desk.cpl_14_40-6.png';
import Recycle32 from '@/assets/windows-icons/shell32.dll_14_254-7.png';
import ControlPanel32 from '@/assets/windows-icons/shell32.dll_14_137-8.png';
import NetworkPlaces from '@/assets/windows-icons/shell32.dll_14_47-8.png';
import SearchResults from '@/assets/icons/search-results.svg';
import SharedFolder48 from '@/assets/windows-icons/shell32.dll_14_267-6.png';
import FileText16 from '@/assets/windows-icons/file-text-16.png';
import FileText32 from '@/assets/windows-icons/file-text-32.png';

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
export const COMPUTER_ICONS = iconSet(Computer16, Computer24, Computer32, Computer48);
export const FOLDER_ICONS = iconSet(Folder16, Folder24, Folder32, Folder48);
export const PICS_ICONS = iconSet(Pics16, Pics24, Pics32, Pics48);
export const MUSIC_ICONS = iconSet(Music16, Music24, Music32, Music48);
export const SHARED_ICONS = uniform(SharedFolder48);
export const FAVORIS_ICONS = iconSet(Favoris16, Favoris24, Favoris32, Favoris48);
export const MYDOCS_ICONS = iconSet(MyDocs24, MyDocs24, MyDocs32, MyDocs48);
export const FILE_TEXT_ICONS = iconSet(FileText16, FileText16, FileText32, FileText32);
export const FILE_GENERIC_ICONS = uniform(BlankFile);
export const HTML_ICONS = iconSet(HtmlFile16, HtmlFile32, HtmlFile32, HtmlFile48);
const AUDIO_ICONS = iconSet(AudioFile16, AudioFile32, AudioFile32, AudioFile48);
const RICH_TEXT_ICONS = iconSet(RichText16, RichText32, RichText32, RichText32);
export const LOCALDISK_ICONS = uniform(LocalDisk48);
export const FLOPPY_ICONS = uniform(Floppy48);
export const CD_ICONS = uniform(Cd48);
export const RECYCLE_ICONS = uniform(Recycle32);
const SEARCH_RESULTS_ICONS = uniform(SearchResults);
export const CONTROL_PANEL_ICONS = uniform(ControlPanel32);

// Icônes uniques (16px) pour le volet des tâches / l'arborescence / les dialogues.
export const MyComputerIcon = Computer16;
export const SharedFolderIcon = SharedFolder48;
export const FolderIcon = Folder16;
export const OpenFolderIcon = OpenFolder;
export const MyDocumentsIcon = MyDocs32;
export const DesktopFolderIcon = Desktop48;
export const RecycleIcon = Recycle32;
export const ControlPanelIcon = ControlPanel32;
export const NetworkPlacesIcon = NetworkPlaces;
export const FileTextIcon = FileText32;
export const LocalDiskIcon = LocalDisk48;
export const FloppyIcon = Floppy48;
export const CdDriveIcon = Cd48;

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

/** Un dossier « images » (vue Miniatures + tâches « Gestion des images » par défaut). */
export const isPictureFolder = (path: string): boolean =>
  normalizePath(path).toLowerCase() === SPECIAL_PATHS.myPictures.toLowerCase();

/** Un dossier « musique ». */
export const isMusicFolder = (path: string): boolean =>
  normalizePath(path).toLowerCase() === SPECIAL_PATHS.myMusic.toLowerCase();

// ---------------------------------------------------------------------------
// Lecteurs virtuels du Poste de travail
// ---------------------------------------------------------------------------

export type DriveGroup = 'hdd' | 'removable';

export interface VirtualDrive {
  id: string;
  /** Clé du libellé affiché, ex. « Disque local (C:) ». */
  labelKey: string;
  icon: string;
  icons: IconSet;
  group: DriveGroup;
  /** Emplacement ouvert au double-clic (null = lecteur non prêt). */
  location: Location | null;
  /** Clé du libellé de type (colonne Type / volet Détails). */
  typeKey: string;
  /** Capacité totale simulée (octets), pour le volet Détails. */
  totalBytes?: number;
  /** Espace libre simulé (octets). */
  freeBytes?: number;
}

/** Lecteurs présentés dans « Poste de travail ». Seul C: est « prêt ». */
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
];

export const driveLabel = (drive: VirtualDrive): string => text(drive.labelKey);
export const driveTypeLabel = (drive: VirtualDrive): string => text(drive.typeKey);

/** Un chemin C:\… correspond-il à un lecteur (racine C:\) ? */
export const isDriveRoot = (path: string): boolean => normalizePath(path) === ROOT_PATH;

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
  mid: 'midi',
  exe: 'application',
  dll: 'library',
  cpl: 'controlPanel',
  htm: 'html',
  html: 'html',
  url: 'internetShortcut',
  zip: 'compressed',
  lnk: 'shortcut',
};

/** Types que l'Explorateur ne masque jamais : leur extension compte. */
const ALWAYS_SHOWN = ['ini', 'inf', 'dll', 'cpl'];

/** Libellé de type d'un fichier d'après son extension (colonne Type). */
export const fileTypeLabel = (name: string): string => {
  const extension = extensionOf(name);
  if (extension === '') return text('type.file');
  const known = KNOWN_TYPES[extension];
  return known ? text(`type.${known}`) : text('type.unknown', { extension: extension.toUpperCase() });
};

/** Libellé de type d'un dossier (racine d'un lecteur, ou dossier). */
export const folderTypeLabel = (path: string): string => text(isDriveRoot(path) ? 'drive.localDisk' : 'type.folder');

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
  mswmm: iconSet(MovieProject16, MovieProject32, MovieProject32, MovieProject48),
  wmv: iconSet(MovieFile16, MovieFile32, MovieFile32, MovieFile48),
};

/** Jeu d'icônes d'un fichier selon son extension. */
export const fileIconSet = (name: string): IconSet => {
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
      const icons = findAppByExecutable(name)?.icons;
      return icons ? iconSet(icons.xsmall, icons.small, icons.medium, icons.large) : uniform(ProgramFile);
    }
    default:
      return FILE_GENERIC_ICONS;
  }
};

/** Jeu d'icônes d'un dossier selon son chemin (dossiers spéciaux reconnus). */
export const folderIconSet = (path: string): IconSet => {
  const p = normalizePath(path).toLowerCase();
  if (p === SPECIAL_PATHS.myDocuments.toLowerCase()) return MYDOCS_ICONS;
  if (p === SPECIAL_PATHS.myPictures.toLowerCase()) return PICS_ICONS;
  if (p === SPECIAL_PATHS.myMusic.toLowerCase()) return MUSIC_ICONS;
  if (p === SPECIAL_PATHS.favoris.toLowerCase()) return FAVORIS_ICONS;
  if (p === SPECIAL_PATHS.sharedDocuments.toLowerCase()) return SHARED_ICONS;
  return FOLDER_ICONS;
};

/** Jeu d'icônes d'une entrée (fichier ou sous-dossier). */
export const entryIconSet = (entry: Pick<FsDirEntry, 'name' | 'type' | 'path'>): IconSet =>
  entry.type === 'folder' ? folderIconSet(entry.path) : fileIconSet(entry.name);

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
  if (isDriveRoot(normalized)) return text('drive.C');
  const special = SPECIAL_NAMES[normalized];
  return special ? i18n.t(`common:places.${special}`) : getBaseName(normalized) || DRIVE;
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
      return isDriveRoot(loc.path) ? LOCALDISK_ICONS : folderIconSet(loc.path);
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
      return loc.place === 'networkPlaces' ? COMPUTER : CONTROL_PANEL;
    case 'folder': {
      if (isDriveRoot(loc.path)) return COMPUTER; // C:\ remonte vers Poste de travail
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

/** Vue par défaut d'un emplacement (Miniatures pour les dossiers d'images). */
export const defaultViewMode = (loc: Location): ViewMode => {
  if (loc.kind === 'control' || (loc.kind === 'system' && loc.place === 'fonts')) return 'icons';
  if (loc.kind === 'search') return 'details';
  return loc.kind === 'folder' && isPictureFolder(loc.path) ? 'thumbnails' : 'tiles';
};
