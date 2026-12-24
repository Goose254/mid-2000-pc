/**
 * Le disque virtuel dans IndexedDB.
 *
 * L'arbre est un seul enregistrement ; les longs contenus (images, sons,
 * films) sont rangés à part, sous leur empreinte, pour n'écrire que ceux qui
 * changent. Une écriture porte l'arbre et ses contenus dans la même
 * transaction : le disque relu est toujours celui d'un instant précis.
 */
import { diskDatabase, MachineId } from '../network/machine';
import { findShares } from './shares';
import type { FsFolderNode, FsNode, PersistedFs } from './types';

const DISK = 'disk';
const CONTENTS = 'contents';
/** Au-delà, un contenu a son propre enregistrement. */
const LONG_CONTENT = 8192;
/** Une base qui ne répond pas ne doit pas empêcher l'ordinateur de démarrer. */
const OPEN_TIMEOUT_MS = 4000;

/** Champs d'un fichier dont le contenu est rangé à part, avec leur empreinte. */
type Links = Partial<Record<'content' | 'dataUrl', string>>;
type StoredNode = FsNode & { links?: Links };

/** Empreinte d'un contenu (cyrb53) et sa longueur. */
export const contentKey = (text: string): string => {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `${text.length}-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
};

const mapNode = (node: FsNode, change: (file: StoredNode) => StoredNode): FsNode =>
  node.type === 'folder' ? { ...node, children: node.children.map((child) => mapNode(child, change)) } : (change(node) as FsNode);

const mapDisk = (disk: PersistedFs, change: (file: StoredNode) => StoredNode): PersistedFs => {
  const folder = (node: FsFolderNode) => mapNode(node, change) as FsFolderNode;
  return {
    ...disk,
    root: folder(disk.root),
    trash: disk.trash.map((item) => ({ ...item, node: mapNode(item.node, change) })),
    ...(disk.media && { media: disk.media.map((medium) => ({ ...medium, root: medium.root && folder(medium.root) })) }),
  };
};

/** Sort les longs contenus de l'arbre ; `known` évite de recalculer leur empreinte. */
export const detachContents = (disk: PersistedFs, known: Map<string, string> = new Map()): { tree: PersistedFs; contents: Map<string, string> } => {
  const contents = new Map<string, string>();
  const tree = mapDisk(disk, (file) => {
    if (file.type !== 'file') return file;
    const links: Links = {};
    for (const field of ['content', 'dataUrl'] as const) {
      const text = file[field];
      if (text === undefined || text.length < LONG_CONTENT) continue;
      const key = known.get(text) ?? contentKey(text);
      contents.set(key, text);
      links[field] = key;
    }
    return Object.keys(links).length === 0 ? file : { ...file, ...(links.content && { content: '' }), ...(links.dataUrl && { dataUrl: undefined }), links };
  });
  return { tree, contents };
};

const attach = (contents: Map<string, string>) => ({ links, ...file }: StoredNode): StoredNode => ({
  ...file,
  ...(links?.content && { content: contents.get(links.content) ?? '' }),
  ...(links?.dataUrl && { dataUrl: contents.get(links.dataUrl) }),
}) as StoredNode;

/** Remet les contenus dans l'arbre. */
export const attachContents = (tree: PersistedFs, contents: Map<string, string>): PersistedFs => mapDisk(tree, attach(contents));

const result = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const openDatabase = (machine?: MachineId): Promise<IDBDatabase> => {
  const request = window.indexedDB.open(diskDatabase(machine), 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(DISK);
    request.result.createObjectStore(CONTENTS);
  };
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('IndexedDB ne répond pas')), OPEN_TIMEOUT_MS));
  return Promise.race([result(request), timeout]);
};

export interface DiskStorage {
  /** Le disque enregistré à l'ouverture ; `null` s'il n'y en a pas. */
  stored: unknown;
  /** Enregistre l'état du disque ; des demandes rapprochées n'en font qu'une. */
  save: (disk: PersistedFs) => void;
  /** Attend la fin des écritures ; faux si la dernière a échoué. */
  flush: () => Promise<boolean>;
  close: () => void;
}

/** Contenus déjà lus sur le disque de l'autre ordinateur ; seuls les nouveaux le sont encore. */
let known = new Map<string, string>();

/** Dossiers partagés du disque d'un ordinateur, tel qu'il est enregistré ; `state` dit s'ils ont changé. */
export const readShares = async (machine: MachineId): Promise<{ shares: FsFolderNode[]; state: string }> => {
  const database = await openDatabase(machine);
  try {
    const reading = database.transaction([DISK, CONTENTS]);
    const tree = (await result(reading.objectStore(DISK).get(DISK))) as PersistedFs | undefined;
    const shares = tree ? findShares(tree.root).map(({ folder }) => folder) : [];
    const keys = new Set<string>();
    shares.forEach((share) => mapNode(share, (file) => {
      Object.values(file.links ?? {}).forEach((key) => keys.add(key));
      return file;
    }));
    const store = reading.objectStore(CONTENTS);
    known = new Map(await Promise.all([...keys].map(async (key): Promise<[string, string]> => [key, known.get(key) ?? ((await result(store.get(key))) as string)])));
    return { shares: shares.map((share) => mapNode(share, attach(known)) as FsFolderNode), state: JSON.stringify(shares) };
  } finally {
    database.close();
  }
};

/**
 * Ouvre le stockage et lit le disque. Rejette si le navigateur n'a pas
 * d'IndexedDB (navigation privée de certains d'entre eux).
 */
export const openDiskStorage = async (onSaved: (isSaved: boolean) => void, machine?: MachineId): Promise<DiskStorage> => {
  const database = await openDatabase(machine);
  const reading = database.transaction([DISK, CONTENTS]);
  const [tree, keys, texts] = await Promise.all([
    result(reading.objectStore(DISK).get(DISK)) as Promise<PersistedFs | undefined>,
    result(reading.objectStore(CONTENTS).getAllKeys()) as Promise<string[]>,
    result(reading.objectStore(CONTENTS).getAll()) as Promise<string[]>,
  ]);
  const loaded = new Map(keys.map((key, index) => [key, texts[index]]));
  let known = new Map(keys.map((key, index) => [texts[index], key]));
  let pending: PersistedFs | null = null;
  let last: Promise<boolean> = Promise.resolve(true);

  const write = (disk: PersistedFs): Promise<boolean> => {
    const { tree: next, contents } = detachContents(disk, known);
    known = new Map([...contents].map(([key, text]) => [text, key]));
    return new Promise((resolve) => {
      try {
        const writing = database.transaction([DISK, CONTENTS], 'readwrite');
        writing.oncomplete = () => resolve(true);
        writing.onabort = () => resolve(false);
        const store = writing.objectStore(CONTENTS);
        // Ce qui est réellement enregistré : un autre onglet a pu y toucher.
        store.getAllKeys().onsuccess = ({ target }) => {
          const present = new Set((target as IDBRequest<string[]>).result);
          present.forEach((key) => !contents.has(key) && store.delete(key));
          contents.forEach((text, key) => !present.has(key) && store.put(text, key));
          writing.objectStore(DISK).put(next, DISK);
        };
      } catch {
        resolve(false);
      }
    });
  };

  return {
    stored: tree ? attachContents(tree, loaded) : null,
    save: (disk) => {
      const isScheduled = pending !== null;
      pending = disk;
      if (isScheduled) return;
      last = Promise.resolve().then(() => {
        const latest = pending!;
        pending = null;
        return write(latest);
      });
      void last.then(onSaved);
    },
    flush: () => last,
    close: () => database.close(),
  };
};
