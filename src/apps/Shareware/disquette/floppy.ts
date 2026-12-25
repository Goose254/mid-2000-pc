/** Les disquettes de la simulation, pour un vrai système : leur arbre devient une image, puis l'image redevient un arbre. */
import { bytesOf, contentOf } from '@/apps/Programs/exe/binary';
import { createFileNode, createFolderNode, findChild, FsFileNode, FsFolderNode, FsNode, isKolibriDisk, KOLIBRI } from '@/common/fs';
import type { FsMedium } from '@/common/fs';
import { FatEntry, isFatFolder, readFloppy, sectorOwners, writeFloppy } from '@/common/fs/fat12';

/** Octets de chaque fichier de la disquette d'origine, par chemin. */
export type Originals = ReadonlyMap<string, Uint8Array>;

const flatten = (entries: FatEntry[], folder = ''): [string, Uint8Array][] =>
  entries.flatMap((entry) => (isFatFolder(entry) ? flatten(entry.children, `${folder}${entry.name}/`) : [[folder + entry.name, entry.bytes] as [string, Uint8Array]]));

export const originalsOf = (image: Uint8Array): Originals => new Map(flatten(readFloppy(image)!.children));

const isSame = (one: Uint8Array, other: Uint8Array): boolean => one.length === other.length && one.every((byte, index) => byte === other[index]);

/** Un fichier dont la simulation ne connaît que la taille garde sa place, vide. */
const bytesIn = (node: FsFileNode, originals: Originals): Uint8Array => {
  const path = node.content.startsWith(KOLIBRI) ? node.content.slice(KOLIBRI.length).replace(/\/\d+$/, '') : null;
  const isElsewhere = node.dataUrl === undefined && node.content.startsWith('builtin:');
  const bytes = path !== null ? originals.get(path) ?? new Uint8Array() : isElsewhere ? new Uint8Array() : bytesOf(node);
  if (bytes.length >= node.size) return bytes;
  const padded = new Uint8Array(node.size);
  padded.set(bytes);
  return padded;
};

const entryOf = (node: FsNode, originals: Originals): FatEntry => {
  const { name, modifiedAt: time, readOnly, hidden } = node;
  const common = { name, time, readOnly, hidden };
  return node.type === 'folder' ? { ...common, children: node.children.map((child) => entryOf(child, originals)) } : { ...common, bytes: bytesIn(node, originals) };
};

/** Image d'une disquette ; `null` si elle n'a jamais été formatée. */
export const imageOf = (medium: FsMedium, original: Uint8Array, originals: Originals): Uint8Array | null => {
  if (!medium.root) return null;
  const volume = { label: medium.root.label ?? '', children: medium.root.children.map((child) => entryOf(child, originals)) };
  return writeFloppy(volume, isKolibriDisk(medium) ? original : undefined);
};

/** À qui est chaque secteur, quand on écrit ces fichiers sur une disquette. */
export const ownersOf = (files: FsNode[], originals: Originals): (string | null)[] => sectorOwners({ label: '', children: files.map((file) => entryOf(file, originals)) });

/** Attributs de l'entrée ; ceux de la simulation (téléchargé, icône...) restent. */
const attributesOf = ({ readOnly, hidden }: FatEntry): Pick<FsNode, 'readOnly' | 'hidden'> => ({ ...(readOnly && { readOnly }), ...(hidden && { hidden }) });

const mergeFile = (before: FsNode | undefined, entry: Exclude<FatEntry, { children: FatEntry[] }>, originals: Originals): FsFileNode => {
  if (before?.type === 'file' && before.name === entry.name && isSame(bytesIn(before, originals), entry.bytes)) return before;
  const { content, dataUrl } = contentOf(entry.name, entry.bytes);
  const node = createFileNode(entry.name, content, entry.time, dataUrl);
  return { ...node, ...attributesOf(entry), ...(before && { id: before.id, createdAt: before.createdAt }) };
};

const mergeFolder = (before: FsFolderNode, entries: FatEntry[], originals: Originals): FsFolderNode => {
  const children = entries.map((entry): FsNode => {
    const known = findChild(before, entry.name);
    if (!isFatFolder(entry)) return mergeFile(known, entry, originals);
    const folder = known?.type === 'folder' ? known : { ...createFolderNode(entry.name, entry.time), ...attributesOf(entry) };
    return mergeFolder(folder.name === entry.name ? folder : { ...folder, name: entry.name }, entry.children, originals);
  });
  const isUnchanged = children.length === before.children.length && children.every((child, index) => child === before.children[index]);
  return isUnchanged ? before : { ...before, children };
};

/**
 * Arbre d'une image revenue de l'émulateur. Ce qui n'a pas changé garde son
 * nœud, avec sa date et son identifiant ; si rien n'a changé, c'est `before`
 * lui-même.
 */
export const mergeImage = (before: FsFolderNode, image: Uint8Array, originals: Originals): FsFolderNode => {
  const volume = readFloppy(image);
  return volume ? mergeFolder(before, volume.children, originals) : before;
};

/** Fichiers dont les octets ont changé, ou qui n'y étaient pas. */
export const changedFiles = (before: FsFolderNode, after: FsFolderNode): FsFileNode[] =>
  after.children.flatMap((child): FsFileNode[] => {
    const known = findChild(before, child.name);
    if (child === known) return [];
    if (child.type === 'folder') return changedFiles(known?.type === 'folder' ? known : { ...child, children: [] }, child);
    return [child];
  });

/** Un texte se lit dans Windows ; tout le reste n'est gardé que par son nom. */
const isText = (bytes: Uint8Array): boolean => bytes.length > 0 && bytes.every((byte) => byte >= 0x20 ? byte < 0x7f : byte === 9 || byte === 10 || byte === 13);
const OPENS_IN_WINDOWS = /\.(png|mid|mp3)$/i;

/** Les deux icônes du Bureau de KolibriOS qui visent des jeux absents de cette disquette. */
const ICONS: [missing: RegExp, instead: string][] = [
  [/name=KOSILKA\r\npath=.*\r\nparam=.*\r\nico=\d+/, 'name=JULIEN\r\npath=TINYPAD\r\nparam=/sys/JULIEN.TXT\r\nico=117'],
  [/name=XONIX\r\npath=.*\r\nparam=.*\r\nico=\d+/, 'name=TANKS\r\npath=/SYS/GAMES/TANKS\r\nparam=\r\nico=67'],
];

/** Ce que Julien met sur sa disquette : KolibriOS tel quel, deux icônes corrigées, et son mot. */
export const julienFiles = (image: Uint8Array, note: string): FsNode[] => {
  const nodeOf = (entry: FatEntry, folder: string): FsNode => {
    if (isFatFolder(entry)) return { ...createFolderNode(entry.name, entry.time), children: entry.children.map((child) => nodeOf(child, `${folder}${entry.name}/`)) };
    const path = folder + entry.name;
    const text = isText(entry.bytes) ? new TextDecoder().decode(entry.bytes) : null;
    if (path === 'SETTINGS/ICON.INI' && text) return createFileNode(entry.name, ICONS.reduce((ini, [missing, instead]) => ini.replace(missing, instead), text), entry.time);
    if (text !== null || OPENS_IN_WINDOWS.test(entry.name)) {
      const { content, dataUrl } = contentOf(entry.name, entry.bytes);
      return createFileNode(entry.name, content, entry.time, dataUrl);
    }
    return createFileNode(entry.name, `${KOLIBRI}${path}/${entry.bytes.length}`, entry.time);
  };
  const { children } = readFloppy(image)!;
  return [...children.map((child) => nodeOf(child, '')), createFileNode('JULIEN.TXT', note.replace(/\r?\n/g, '\r\n'), new Date(2005, 9, 29, 23, 41).getTime())];
};
