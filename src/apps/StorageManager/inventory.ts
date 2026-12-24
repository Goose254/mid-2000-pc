/** Inventaire de ce que le simulateur a enregistré dans ce navigateur. */
import { getBaseName } from '@/common/fs';
import { diskDatabase, localKey, MachineId, MACHINES } from '@/common/network/machine';
import { countEntries, describeKey, Entry, Group, GROUPS, LANGUAGE_KEY, pointIdOf } from './catalog';
import { CONTENT_TABLE, DiskFacts, inspectTree, readDisk, StoredDisk, TREE_TABLE } from './database';

interface ItemBase {
  id: string;
  /** Ordinateur à qui il appartient ; `null` s'il est commun aux deux. */
  machine: MachineId | null;
  /** Nom exact dans le navigateur. */
  key: string;
  /** Contenu, en texte. */
  text: string;
  /** Octets de ce texte en UTF-8. */
  size: number;
  entries: number;
}

export interface SettingItem extends ItemBase {
  kind: 'setting';
  /** La clé sans le préfixe de l'ordinateur. */
  name: string;
  entry: Entry;
}

/** L'arborescence du disque virtuel : un seul enregistrement. */
export interface TreeItem extends ItemBase {
  kind: 'tree';
  machine: MachineId;
  disk: StoredDisk;
  facts: DiskFacts;
}

/** Un long contenu (image, son, film) rangé à part. */
export interface ContentItem extends ItemBase {
  kind: 'content';
  machine: MachineId;
  /** Fichiers du disque virtuel qui s'en servent. */
  files: string[];
}

export type StoredItem = SettingItem | TreeItem | ContentItem;

const encoder = new TextEncoder();
export const byteSize = (text: string): number => encoder.encode(text).length;

const settingItem = (key: string, name: string, machine: MachineId | null, entry: Entry, text: string): SettingItem => ({
  kind: 'setting',
  id: `local:${key}`,
  machine,
  key,
  name,
  entry,
  text,
  size: byteSize(text),
  entries: entry.shape === 'text' ? 1 : countEntries(entry, text),
});

/** Fiche d'une clé telle que le navigateur la connaît ; `null` si elle n'est pas au simulateur. */
export const ownerOf = (key: string): { machine: MachineId | null; name: string; entry: Entry } | null => {
  const isSalon = localKey(key, 'salon') !== null;
  const name = localKey(key, isSalon ? 'salon' : 'bureau')!;
  const entry = describeKey(name);
  if (!entry || (isSalon && name === LANGUAGE_KEY)) return null;
  return { machine: name === LANGUAGE_KEY ? null : isSalon ? 'salon' : 'bureau', name, entry };
};

/** Clés du simulateur ; le nom des autres est écarté, leur valeur n'est jamais lue. */
export const listSettings = (storage: Pick<Storage, 'length' | 'key' | 'getItem'>): SettingItem[] => {
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter((key) => key !== null);
  return keys.flatMap((key) => {
    const owner = ownerOf(key);
    const text = owner && storage.getItem(key);
    return owner && text !== null ? [settingItem(key, owner.name, owner.machine, owner.entry, text)] : [];
  });
};

export const listDisk = (machine: MachineId, disk: StoredDisk): (TreeItem | ContentItem)[] => {
  const facts = disk.tree && inspectTree(disk.tree);
  const contents = [...disk.contents].map(([key, text]): ContentItem => {
    const files = facts?.users.get(key) ?? [];
    return { kind: 'content', id: `${machine}:content:${key}`, machine, key, text, size: byteSize(text), entries: files.length, files };
  });
  if (!disk.tree || !facts) return contents;
  const text = JSON.stringify(disk.tree);
  return [{ kind: 'tree', id: `${machine}:tree`, machine, key: TREE_TABLE, text, size: byteSize(text), entries: facts.files + facts.folders, disk, facts }, ...contents];
};

/** Tout ce qui est enregistré : le `localStorage` et les disques des deux ordinateurs. */
export const readInventory = async (): Promise<StoredItem[]> => {
  const disks = await Promise.all(
    (Object.keys(MACHINES) as MachineId[]).map(async (machine) => {
      const disk = await readDisk(machine).catch(() => null);
      return disk ? listDisk(machine, disk) : [];
    })
  );
  let settings: SettingItem[] = [];
  try {
    settings = listSettings(window.localStorage);
  } catch {
    // Le navigateur refuse l'accès au stockage : il n'y a rien à montrer.
  }
  return [...disks.flat(), ...settings];
};

/** Dossier de l'arborescence : des sous-dossiers, ou des éléments. */
export interface StorageNode {
  id: string;
  kind: 'root' | 'machine' | 'database' | 'table' | 'local' | 'group';
  machine: MachineId | null;
  /** Nom technique de l'emplacement. */
  key: string;
  group?: Group;
  children: StorageNode[];
  /** Éléments rangés directement dans ce dossier. */
  items: StoredItem[];
}

export const itemsUnder = ({ items, children }: StorageNode): StoredItem[] => [...items, ...children.flatMap(itemsUnder)];
export const flatten = (node: StorageNode): StorageNode[] => [node, ...node.children.flatMap(flatten)];

const databaseNode = (machine: MachineId, items: StoredItem[]): StorageNode[] => {
  const table = (key: string, kind: StoredItem['kind']): StorageNode => ({
    id: `${machine}/${key}`,
    kind: 'table',
    machine,
    key,
    children: [],
    items: items.filter((item) => item.kind === kind),
  });
  const tables = [table(TREE_TABLE, 'tree'), table(CONTENT_TABLE, 'content')];
  return tables.every((node) => node.items.length === 0)
    ? []
    : [{ id: `${machine}/database`, kind: 'database', machine, key: diskDatabase(machine), children: tables, items: [] }];
};

const localNode = (machine: MachineId, items: StoredItem[]): StorageNode[] => {
  const groups = GROUPS.map((group): StorageNode => ({
    id: `${machine}/${group}`,
    kind: 'group',
    machine,
    key: 'localStorage',
    group,
    children: [],
    items: items.filter((item) => item.kind === 'setting' && item.entry.group === group),
  })).filter((node) => node.items.length > 0);
  return groups.length === 0 ? [] : [{ id: `${machine}/local`, kind: 'local', machine, key: 'localStorage', children: groups, items: [] }];
};

/** Arborescence de gauche : les ordinateurs, puis leur disque et leurs réglages. */
export const buildTree = (items: StoredItem[]): StorageNode => ({
  id: 'root',
  kind: 'root',
  machine: null,
  key: '',
  items: items.filter(({ machine }) => machine === null),
  children: (Object.keys(MACHINES) as MachineId[]).flatMap((machine) => {
    const own = items.filter((item) => item.machine === machine);
    const children = [...databaseNode(machine, own), ...localNode(machine, own)];
    return children.length === 0 ? [] : [{ id: machine, kind: 'machine' as const, machine, key: '', children, items: [] }];
  }),
});

/** Fichier d'origine d'un contenu, pour l'exporter sous son vrai nom. */
export const fileNameOf = ({ files, key }: ContentItem): string => (files.length > 0 ? getBaseName(files[0]) : key);

/** Variables du nom compréhensible d'un réglage : le numéro d'un point de restauration. */
export const labelValues = ({ name }: SettingItem) => ({ id: pointIdOf(name) ?? '' });
