/**
 * Dossiers partagés sur le réseau. Chaque ordinateur garde un reflet de ceux de
 * l'autre ; ce qu'il y change part sous forme de différences, que le
 * propriétaire applique à son disque. Les nœuds ont le même identifiant des
 * deux côtés, et appliquer deux fois la même différence ne change rien.
 */
import type { FolderShare, FsFolderNode, FsNode } from './types';

/** Dossier partagé, et son chemin sur le disque de son ordinateur. */
export interface SharedFolder {
  folder: FsFolderNode & { share: FolderShare };
  path: string;
}

/** Partages d'un disque, dans l'ordre de leur nom. */
export const findShares = (root: FsFolderNode): SharedFolder[] => {
  const found: SharedFolder[] = [];
  const visit = (folder: FsFolderNode, path: string): void => {
    if (folder.share) found.push({ folder: folder as SharedFolder['folder'], path: path === 'C:' ? 'C:\\' : path });
    folder.children.forEach((child) => child.type === 'folder' && visit(child, `${path}\\${child.name}`));
  };
  visit(root, 'C:');
  return found.sort((a, b) => a.folder.share.name.localeCompare(b.folder.share.name));
};

export const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/** Un dossier copié, déplacé ou supprimé n'est plus partagé. */
export const stopSharing = (node: FsNode): void => {
  if (node.type !== 'folder') return;
  delete node.share;
  node.children.forEach(stopSharing);
};

/** Ce qu'on a fait dans un partage. */
export type FsChange =
  | { kind: 'remove'; id: string }
  /** Élément nouveau, déplacé, ou fichier réécrit. */
  | { kind: 'put'; parentId: string; node: FsNode }
  /** Nom, dates ou apparence d'un dossier. */
  | { kind: 'set'; id: string; fields: Omit<FsFolderNode, 'children' | 'id' | 'type' | 'share'> };

const ownFields = (folder: FsFolderNode) => {
  const fields: Partial<FsFolderNode> = { ...folder };
  for (const key of ['children', 'id', 'type', 'share'] as const) delete fields[key];
  return fields as Extract<FsChange, { kind: 'set' }>['fields'];
};

const isSameFile = (a: FsNode, b: FsNode): boolean =>
  a.type === 'file' && b.type === 'file' && a.content === b.content && a.dataUrl === b.dataUrl &&
  JSON.stringify({ ...a, content: '', dataUrl: '' }) === JSON.stringify({ ...b, content: '', dataUrl: '' });

/** Différences entre deux états d'un dossier. */
export const diffFolder = (before: FsFolderNode, after: FsFolderNode): FsChange[] => {
  const removed: FsChange[] = [];
  const others: FsChange[] = [];
  const compare = (from: FsFolderNode, to: FsFolderNode): void => {
    const [fields, previous] = [ownFields(to), ownFields(from)];
    if (JSON.stringify(fields) !== JSON.stringify(previous)) others.push({ kind: 'set', id: to.id, fields });
    const former = new Map(from.children.map((child) => [child.id, child]));
    for (const child of to.children) {
      const known = former.get(child.id);
      former.delete(child.id);
      if (known?.type === 'folder' && child.type === 'folder') compare(known, child);
      else if (!known || !isSameFile(known, child)) others.push({ kind: 'put', parentId: to.id, node: child });
    }
    former.forEach((_, id) => removed.push({ kind: 'remove', id }));
  };
  compare(before, after);
  // D'abord ce qui part : un élément déplacé a deux différences.
  return [...removed, ...others];
};

/** Applique des différences à un dossier, sur place. Le dossier partagé lui-même garde son nom. */
export const applyChanges = (root: FsFolderNode, changes: FsChange[]): void => {
  const parents = new Map<string, FsFolderNode>();
  const folders = new Map<string, FsFolderNode>();
  const register = (folder: FsFolderNode): void => {
    folders.set(folder.id, folder);
    folder.children.forEach((child) => {
      parents.set(child.id, folder);
      if (child.type === 'folder') register(child);
    });
  };
  register(root);
  const detach = (id: string): void => {
    const parent = parents.get(id);
    if (parent) parent.children = parent.children.filter((child) => child.id !== id);
    parents.delete(id);
  };
  for (const change of changes) {
    if (change.kind === 'remove') detach(change.id);
    else if (change.kind === 'put') {
      const parent = folders.get(change.parentId);
      // Son dossier a disparu entre-temps chez le propriétaire.
      if (!parent) continue;
      const node = structuredClone(change.node);
      detach(node.id);
      // Créé des deux côtés à la fois sous le même nom : le dernier arrivé reste.
      parent.children = [...parent.children.filter(({ name }) => !sameName(name, node.name)), node];
      parents.set(node.id, parent);
      if (node.type === 'folder') register(node);
    } else {
      const folder = folders.get(change.id);
      if (!folder) continue;
      const { name, ...fields } = change.fields;
      // Un réglage retiré ne doit pas survivre.
      for (const key of ['look', 'readOnly', 'hidden'] as const) delete folder[key];
      Object.assign(folder, fields, folder !== root && { name });
    }
  }
};
