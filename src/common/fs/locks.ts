/** Fichiers en cours d'utilisation : un programme lancé ne s'efface pas. */
import type { FsNode } from './types';

const inUse = new Map<string, number>();

/** Retient un fichier par son identifiant, qui le suit s'il est renommé. Rend de quoi le relâcher. */
export const lockFile = (id: string): (() => void) => {
  inUse.set(id, (inUse.get(id) ?? 0) + 1);
  let isHeld = true;
  return () => {
    if (!isHeld) return;
    isHeld = false;
    const left = (inUse.get(id) ?? 1) - 1;
    if (left > 0) inUse.set(id, left);
    else inUse.delete(id);
  };
};

/** Vrai si ce fichier, ou l'un de ceux du dossier, est utilisé. */
export const isInUse = (node: FsNode): boolean =>
  inUse.size > 0 && (node.type === 'folder' ? node.children.some(isInUse) : inUse.has(node.id));
