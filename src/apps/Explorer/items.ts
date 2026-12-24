/**
 * Construction des « éléments » affichés par l'Explorateur, unifiés quelle que
 * soit la source : entrées d'un dossier (FS), lecteurs virtuels du Poste de
 * travail, ou éléments de la Corbeille. Les vues (Détails, Icônes, Mosaïques…)
 * consomment ce type unique `ExplorerItem`.
 */
import i18n from 'i18next';
import { systemDate } from '@/common/utils/systemClock';
import { fileKind, isNetworkPath, isRoot, occupiedBytes, useFsStore } from '@/common/fs';
import type { FsDirEntry, TrashItem } from '@/common/fs';
import { Applet, AppletAction, appletName } from './controlPanel';
import type { ItemCommand } from './systemFolders';
import {
  driveLabel,
  driveTypeLabel,
  entryIconSet,
  entryTypeLabel,
  fileDisplayName,
  folderDisplayName,
  folderLocation,
  formatDateTime,
  formatDiskSize,
  formatSize,
  IconSet,
  isArchive,
  isSystemFolder,
  Location,
  pickIcon,
  VirtualDrive,
} from './model';

/** Nature d'affichage d'un élément. */
export type ItemKind = 'folder' | 'file' | 'drive' | 'applet';

export interface ExplorerItem {
  /** Clé unique de sélection (chemin FS, `drive:<id>`, ou `trash:<id>`). */
  key: string;
  /** Nom réel, extension comprise. */
  name: string;
  /** Nom affiché : traduit pour un dossier spécial, sans l'extension si elle est masquée. */
  label: string;
  kind: ItemKind;
  /** Icône 32px (usage courant : volet Détails, barre d'état…). */
  icon: string;
  /** Jeu d'icônes multi-tailles (les vues choisissent 16/32/48). */
  icons: IconSet;
  /** Libellé de type (colonne Type / volet Détails). */
  typeLabel: string;
  /** Taille en octets (0 pour dossiers/lecteurs). */
  size: number;
  /** Date de modification, ou de suppression dans la Corbeille (ms epoch). */
  modifiedAt: number;
  /** Emplacement ouvert au double-clic (dossier/lecteur) ou null (fichier). */
  navigateTo: Location | null;
  /** Chemin FS (fichier/dossier) ou null (lecteur non prêt, Corbeille). */
  path: string | null;
  /**
   * L'élément peut-il être renommé, coupé ou supprimé ? Faux pour les lecteurs,
   * les éléments de la Corbeille et les dossiers dont Windows a besoin.
   */
  editable: boolean;
  /** Deuxième ligne des Mosaïques ; vide pour un dossier ou un lecteur. */
  secondary?: string;
  /** Dossier d'origine d'un élément de la Corbeille, ou qui contient un résultat de recherche. */
  origin?: string;
  /** Capacité et espace libre d'un lecteur prêt. */
  totalBytes?: number;
  freeBytes?: number;
  /** Raccourci : son icône porte une flèche. */
  shortcut?: boolean;
  /** Dossier partagé : une main sous son icône. */
  isShared?: boolean;
  /** Fichier caché, montré estompé. */
  hidden?: boolean;
  /** Icône du Panneau de configuration : son action et sa description. */
  action?: AppletAction;
  comment?: string;
  /** Autres actions proposées par un élément d'un dossier de Windows. */
  commands?: ItemCommand[];
  /** Imprimante par défaut : son icône porte une coche. */
  isDefault?: boolean;
  /** Lecteur vide, ou disque jamais formaté : l'ouvrir pose une question. */
  notReady?: boolean;
  /** Le lecteur lui-même. */
  drive?: VirtualDrive;
  /** Copié sur un CD, pas encore gravé. */
  isPending?: boolean;
}

const entryLabel = (type: FsDirEntry['type'], name: string, path: string): string =>
  type === 'folder' ? folderDisplayName(path) : fileDisplayName(name);

/** Icônes d'une entrée ; un raccourci porte celles de sa cible. */
const iconsOf = (entry: FsDirEntry): IconSet => {
  if (entry.type === 'folder' || fileKind(entry.name) !== 'shortcut') return entryIconSet(entry);
  const fs = useFsStore.getState();
  const target = fs.readFile(entry.path);
  const stat = fs.exists(target) ? fs.stat(target) : null;
  return entryIconSet(stat ?? entry);
};

/** Ce que pèse un dossier compressé : un peu plus de la moitié de son contenu. */
const archiveSize = (path: string): number => {
  const node = useFsStore.getState().node(path);
  return 22 + (node ? Math.round(occupiedBytes(node) * 0.55) : 0);
};

/** Entrée de dossier FS → élément d'affichage. */
export const entryToItem = (entry: FsDirEntry): ExplorerItem => ({
  key: entry.path,
  name: entry.name,
  label: entryLabel(entry.type, entry.name, entry.path),
  kind: entry.type,
  icon: pickIcon(iconsOf(entry), 32),
  icons: iconsOf(entry),
  typeLabel: entryTypeLabel(entry),
  size: isArchive(entry.path) && entry.type === 'folder' ? archiveSize(entry.path) : entry.size,
  modifiedAt: entry.modifiedAt,
  navigateTo: entry.type === 'folder' ? folderLocation(entry.path) : null,
  path: entry.path,
  editable: !isSystemFolder(entry.path) && !(isNetworkPath(entry.path) && isRoot(entry.path)),
  secondary: entry.type === 'folder' ? '' : undefined,
  hidden: entry.hidden,
  isShared: entry.isShared,
  isPending: entry.pending,
  shortcut: fileKind(entry.name) === 'shortcut',
});

/** Un lecteur se renomme aussi : c'est son nom de volume qui change. */
export const canRename = (item: ExplorerItem): boolean =>
  item.editable || (item.drive !== undefined && (item.drive.group === 'hdd' || (item.drive.medium?.root != null && ['floppy', 'usb'].includes(item.drive.medium.kind))));

/** Nom que l'on modifie : sans la lettre d'un lecteur. */
export const renameText = (item: ExplorerItem): string => (item.drive ? item.drive.volume ?? '' : item.label);

/** Lecteur virtuel → élément d'affichage (vue Poste de travail). */
export const driveToItem = (drive: VirtualDrive): ExplorerItem => ({
  key: `drive:${drive.id}`,
  name: driveLabel(drive),
  label: driveLabel(drive),
  kind: 'drive',
  icon: drive.icon,
  icons: drive.icons,
  typeLabel: driveTypeLabel(drive),
  size: 0,
  modifiedAt: 0,
  navigateTo: drive.location,
  path: drive.location?.kind === 'folder' ? drive.location.path : null,
  editable: false,
  secondary: '',
  totalBytes: drive.totalBytes,
  freeBytes: drive.freeBytes,
  notReady: drive.location === null,
  isShared: drive.id === 'C' && useFsStore.getState().root.share !== undefined,
  drive,
});

/** Icône du Panneau de configuration → élément d'affichage. */
export const appletToItem = ({ id, icon, action }: Applet): ExplorerItem => ({
  key: `applet:${id}`,
  name: appletName(id),
  label: appletName(id),
  kind: 'applet',
  icon,
  icons: { 16: icon, 24: icon, 32: icon, 48: icon },
  typeLabel: i18n.t('Explorer:type.applet'),
  size: 0,
  modifiedAt: 0,
  navigateTo: null,
  path: null,
  editable: false,
  action,
  comment: i18n.t(`Explorer:applet.${id}.comment`),
});

/** Préfixe de la clé de sélection des éléments de la Corbeille (`trash:<id>`). */
export const TRASH_KEY_PREFIX = 'trash:';

/** Élément de Corbeille → élément d'affichage (avec emplacement d'origine). */
export const trashToItem = ({ id, node, originalPath, originalParent, deletedAt }: TrashItem): ExplorerItem => {
  const entry = { name: node.name, type: node.type, path: originalPath };
  return {
    key: `${TRASH_KEY_PREFIX}${id}`,
    name: node.name,
    label: entryLabel(node.type, node.name, originalPath),
    kind: node.type,
    icon: pickIcon(entryIconSet(entry), 32),
    icons: entryIconSet(entry),
    typeLabel: entryTypeLabel(entry),
    size: node.type === 'file' ? node.size : 0,
    modifiedAt: deletedAt,
    navigateTo: null,
    path: null,
    editable: false,
    origin: originalParent,
  };
};

// ---------------------------------------------------------------------------
// Colonnes et tri
// ---------------------------------------------------------------------------

export type SortKey = 'name' | 'size' | 'type' | 'modifiedAt' | 'origin' | 'totalBytes' | 'freeBytes' | 'comment';
export type SortDir = 'asc' | 'desc';

/** Colonnes de la vue Détails, qui sont aussi les critères de tri. */
export const columnsFor = (location: Location): SortKey[] => {
  switch (location.kind) {
    case 'computer':
      return ['name', 'type', 'totalBytes', 'freeBytes'];
    case 'trash':
      return ['name', 'origin', 'modifiedAt', 'size', 'type'];
    case 'control':
      return ['name', 'comment'];
    case 'system':
    case 'host':
      return ['name', 'type', 'comment'];
    case 'search':
      return ['name', 'origin', 'size', 'type', 'modifiedAt'];
    case 'folder':
      return ['name', 'size', 'type', 'modifiedAt'];
  }
};

/** Clé du nom d'une colonne ; dans la Corbeille, la date est celle de suppression. */
export const columnLabelKey = (column: SortKey, location: Location): string => {
  if (column === 'modifiedAt' && location.kind === 'trash') return 'column.deletedAt';
  if (column === 'origin' && location.kind === 'search') return 'column.inFolder';
  return `column.${column}`;
};

export const columnText = (item: ExplorerItem, column: SortKey): string => {
  switch (column) {
    case 'name':
      return item.label;
    case 'type':
      return item.typeLabel;
    case 'origin':
      return item.origin ?? '';
    case 'comment':
      return item.comment ?? '';
    case 'size':
      return item.kind === 'file' ? formatSize('file', item.size) : '';
    case 'modifiedAt':
      return item.modifiedAt > 0 ? formatDateTime(item.modifiedAt) : '';
    case 'totalBytes':
    case 'freeBytes':
      return item[column] === undefined ? '' : formatDiskSize(item[column]);
  }
};

const compareText = (a: string, b: string): number =>
  a.localeCompare(b, i18n.language, { sensitivity: 'base', numeric: true });

/** Trie des éléments, dossiers toujours avant les fichiers. */
export const sortItems = (items: ExplorerItem[], key: SortKey, direction: SortDir): ExplorerItem[] => {
  const sign = direction === 'asc' ? 1 : -1;
  const compare = (a: ExplorerItem, b: ExplorerItem): number => {
    // Les lecteurs se rangent par lettre, quel que soit leur nom.
    if (key === 'name' && a.drive && b.drive) return compareText(a.drive.id, b.drive.id);
    if (key === 'name' || key === 'type' || key === 'origin' || key === 'comment') return compareText(columnText(a, key), columnText(b, key));
    return (a[key] ?? 0) - (b[key] ?? 0);
  };
  return [...items].sort((a, b) => {
    if ((a.kind === 'folder') !== (b.kind === 'folder')) return a.kind === 'folder' ? -1 : 1;
    return sign * (compare(a, b) || compareText(a.label, b.label));
  });
};

// ---------------------------------------------------------------------------
// Groupes
// ---------------------------------------------------------------------------

export interface ExplorerGroup {
  title: string;
  items: ExplorerItem[];
}

const DAY = 24 * 60 * 60 * 1000;

const groupTitle = (item: ExplorerItem, key: SortKey): string => {
  const title = (name: string) => i18n.t(`Explorer:group.${name}`);
  switch (key) {
    case 'type':
      return item.typeLabel;
    case 'size':
      if (item.kind === 'folder') return title('folders');
      if (item.size === 0) return title('zero');
      if (item.size < 32 * 1024) return title('tiny');
      return title(item.size < 100 * 1024 ? 'small' : item.size < 1024 * 1024 ? 'medium' : 'large');
    case 'modifiedAt': {
      const midnight = systemDate().setHours(0, 0, 0, 0);
      if (item.modifiedAt >= midnight) return title('today');
      if (item.modifiedAt >= midnight - DAY) return title('yesterday');
      return title(item.modifiedAt >= midnight - 7 * DAY ? 'lastWeek' : 'older');
    }
    default: {
      const initial = (key === 'origin' ? item.origin ?? '' : item.label.charAt(0)).toLocaleUpperCase();
      return initial || '?';
    }
  }
};

/** « Afficher par groupe » : regroupe des éléments déjà triés selon leur critère de tri. */
export const groupItems = (items: ExplorerItem[], key: SortKey): ExplorerGroup[] => {
  const groups = new Map<string, ExplorerItem[]>();
  for (const item of items) {
    const title = groupTitle(item, key);
    groups.set(title, [...(groups.get(title) ?? []), item]);
  }
  return [...groups].map(([title, grouped]) => ({ title, items: grouped }));
};
