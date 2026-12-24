/** Lecture directe des bases IndexedDB du simulateur, sans jamais en créer une. */
import type { FsNode, PersistedFs } from '@/common/fs';
import { DRIVE_OF } from '@/common/fs';
import { diskDatabase, MachineId } from '@/common/network/machine';

export const TREE_TABLE = 'disk';
export const CONTENT_TABLE = 'contents';

export interface StoredDisk {
  /** L'arbre tel qu'enregistré : les longs contenus y sont remplacés par leur empreinte. */
  tree: PersistedFs | null;
  contents: Map<string, string>;
}

const result = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** `null` si la base n'existe pas : l'ouvrir la créerait, on y renonce aussitôt. */
const openExisting = (machine: MachineId): Promise<IDBDatabase | null> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const request = indexedDB.open(diskDatabase(machine));
    let isMissing = false;
    request.onupgradeneeded = () => {
      isMissing = true;
      request.transaction?.abort();
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => (isMissing ? resolve(null) : reject(request.error));
  });

export const readDisk = async (machine: MachineId): Promise<StoredDisk | null> => {
  const database = await openExisting(machine);
  if (!database) return null;
  try {
    const reading = database.transaction([TREE_TABLE, CONTENT_TABLE]);
    const store = reading.objectStore(CONTENT_TABLE);
    const [tree, keys, texts] = await Promise.all([
      result(reading.objectStore(TREE_TABLE).get(TREE_TABLE)) as Promise<PersistedFs | undefined>,
      result(store.getAllKeys()) as Promise<string[]>,
      result(store.getAll()) as Promise<string[]>,
    ]);
    return { tree: tree ?? null, contents: new Map(keys.map((key, index) => [key, texts[index]])) };
  } finally {
    database.close();
  }
};

/** Vide les deux tables ; au démarrage, l'ordinateur y range un disque neuf. */
export const clearDisk = async (machine: MachineId): Promise<void> => {
  const database = await openExisting(machine);
  if (!database) return;
  try {
    await new Promise<void>((resolve, reject) => {
      const writing = database.transaction([TREE_TABLE, CONTENT_TABLE], 'readwrite');
      writing.oncomplete = () => resolve();
      writing.onabort = () => reject(writing.error);
      writing.objectStore(TREE_TABLE).clear();
      writing.objectStore(CONTENT_TABLE).clear();
    });
  } finally {
    database.close();
  }
};

type LinkedNode = FsNode & { links?: Record<string, string> };

export interface DiskFacts {
  files: number;
  folders: number;
  /** Éléments à la Corbeille. */
  trash: number;
  /** Disquettes, CD et clés USB. */
  media: number;
  /** Fichiers qui se servent de chaque contenu rangé à part. */
  users: Map<string, string[]>;
}

/** Ce que contient l'arbre d'un disque, Corbeille et disques amovibles compris. */
export const inspectTree = ({ root, trash, media = [] }: PersistedFs): DiskFacts => {
  const facts: DiskFacts = { files: 0, folders: 0, trash: trash.length, media: media.length, users: new Map() };
  const visit = (node: LinkedNode, path: string): void => {
    if (node.type === 'folder') {
      facts.folders += 1;
      node.children.forEach((child) => visit(child, `${path}\\${child.name}`));
      return;
    }
    facts.files += 1;
    Object.values(node.links ?? {}).forEach((key) => facts.users.set(key, [...(facts.users.get(key) ?? []), path]));
  };
  root.children.forEach((child) => visit(child, `C:\\${child.name}`));
  trash.forEach(({ node, originalPath }) => visit(node, originalPath));
  media.forEach(({ kind, root: volume }) => volume?.children.forEach((child) => visit(child, `${DRIVE_OF[kind]}\\${child.name}`)));
  return facts;
};
