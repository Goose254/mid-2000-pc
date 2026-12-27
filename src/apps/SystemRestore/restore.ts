/** Ce qu'un point de restauration garde et remet en place. Fonctions pures. */
import { extensionOf, FsFolderNode, FsNode } from '@/common/fs';

/** Réglages de Windows et des programmes : le contenu brut du stockage, clé par clé. */
export type Settings = Record<string, string>;

export interface Snapshot {
  settings: Settings;
  /** Le disque, sans les documents. */
  files: FsFolderNode;
}

export type PointKind = 'manual' | 'checkpoint' | 'restore';

export interface RestorePoint {
  id: number;
  time: number;
  kind: PointKind;
  /** Description tapée par l'utilisateur ; les autres points ont un nom fixe. */
  name?: string;
}

export interface RenamedItem {
  before: string;
  after: string;
  folder: string;
}

export const PREFIX = 'mid-2000-pc-';
/** Réglages nommés avant que le projet n'ait son préfixe. */
const FORMER_KEYS = ['desktop-icon-positions-v1', 'minesweeper-options-v1'];
/**
 * Ce que Windows laisse tel quel : le disque (traité à part), les points
 * eux-mêmes, les comptes, le courrier, l'historique, les favoris, le journal,
 * ce qui appartient à la machine (heure, BIOS), et ce que l'on a gagné en jouant.
 */
const EXCLUDED = ['fs', 'restore', 'users', 'mail', 'contacts', 'messenger', 'recent', 'browser', 'web', 'events', 'tour', 'cmos', 'clock-offset', 'task-check', 'tried', 'licences', 'home-page', 'josette', 'kevin', 'kevin-site', 'kevin-countdown'];

const isSetting = (key: string): boolean =>
  FORMER_KEYS.includes(key) || (key.startsWith(PREFIX) && !EXCLUDED.some((name) => new RegExp(`^${PREFIX}${name}-(v\\d|point)`).test(key)));

/** Dossiers personnels, jamais surveillés. */
const PERSONAL = /^C:\\(Mes documents|Documents and Settings\\[^\\]+\\(Mes documents|Favoris|Cookies|Recent))$/i;
/** Documents : Windows XP ne surveille que les programmes et leurs réglages. */
const DOCUMENTS = new Set(
  'txt text log csv rtf doc xls ppt htm html url bmp jpg jpeg gif png tif tiff mp3 wav wma mid midi avi wmv mswmm wab eml pbk'.split(' ')
);

/** Les niveaux de jeu apportés par l'utilisateur aussi : trop gros pour un point. */
const isLevels = (node: FsNode): boolean => node.type === 'file' && extensionOf(node.name) === 'wad' && node.dataUrl !== undefined;
const isDocument = (node: FsNode): boolean => node.type === 'file' && (DOCUMENTS.has(extensionOf(node.name)) || isLevels(node));
const pathOf = (parent: string, node: FsNode): string => `${parent}\\${node.name}`;
const isSameName = (a: FsNode, b: FsNode): boolean => a.name.toLowerCase() === b.name.toLowerCase();

const withoutDocuments = (folder: FsFolderNode, path: string): FsFolderNode => ({
  ...folder,
  children: folder.children
    .filter((node) => !isDocument(node) && !PERSONAL.test(pathOf(path, node)))
    .map((node) => (node.type === 'folder' ? withoutDocuments(node, pathOf(path, node)) : node)),
});

export const takeSnapshot = (stored: Settings, root: FsFolderNode): Snapshot => ({
  settings: Object.fromEntries(Object.entries(stored).filter(([key]) => isSetting(key))),
  files: withoutDocuments(root, 'C:'),
});

/** Nom libre dans un dossier : « Jeux (2) ». */
const freeName = (name: string, taken: FsNode[]): string => {
  let number = 2;
  while (taken.some((node) => node.name.toLowerCase() === `${name} (${number})`.toLowerCase())) number += 1;
  return `${name} (${number})`;
};

/** Dossier tel qu'au moment du point, plus les documents qui s'y trouvent aujourd'hui. */
const mergeFolder = (saved: FsFolderNode | undefined, current: FsFolderNode, path: string, renamed: RenamedItem[]): FsFolderNode => {
  const children: FsNode[] = [];
  current.children.forEach((node) => {
    const nodePath = pathOf(path, node);
    if (isDocument(node) || PERSONAL.test(nodePath)) {
      children.push(node);
      return;
    }
    if (node.type === 'file') return;
    const before = saved?.children.find((other) => isSameName(other, node));
    const merged = mergeFolder(before?.type === 'folder' ? before : undefined, node, nodePath, renamed);
    // Un dossier apparu depuis ne reste que pour les documents qu'il contient.
    if (before?.type === 'folder' || merged.children.length > 0) children.push(merged);
  });
  saved?.children.forEach((node) => {
    const rival = children.find((other) => isSameName(other, node));
    if (rival && rival.type === node.type) return;
    if (rival) {
      const after = freeName(rival.name, children);
      renamed.push({ before: rival.name, after, folder: path });
      children[children.indexOf(rival)] = { ...rival, name: after };
    }
    children.push(node);
  });
  return { ...(saved ?? current), children };
};

/** Disque et réglages une fois le point remis en place. */
export const applySnapshot = (snapshot: Snapshot, stored: Settings, root: FsFolderNode) => {
  const renamed: RenamedItem[] = [];
  const files = mergeFolder(snapshot.files, root, 'C:', renamed);
  const removed = Object.keys(stored).filter((key) => isSetting(key) && !(key in snapshot.settings));
  return { files, settings: snapshot.settings, removed, renamed };
};

const dayOf = (time: number): number => new Date(time).setHours(0, 0, 0, 0);
export const isSameDay = (a: number, b: number): boolean => dayOf(a) === dayOf(b);

/** Jour à points le plus proche avant (-1) ou après (1) ; aujourd'hui compte comme un jour à montrer. */
export const nextDay = (day: number, direction: 1 | -1, points: RestorePoint[], today: number): number => {
  const days = [...points.map(({ time }) => dayOf(time)), ...(direction > 0 ? [dayOf(today)] : [])].filter((other) => (other - dayOf(day)) * direction > 0);
  if (days.length === 0) return day;
  return direction > 0 ? Math.min(...days) : Math.max(...days);
};

/** Points à effacer, les plus anciens d'abord, pour n'en garder que `limit`. */
export const surplus = (points: RestorePoint[], limit: number): RestorePoint[] =>
  [...points].sort((a, b) => a.time - b.time || a.id - b.id).slice(0, Math.max(0, points.length - limit));
