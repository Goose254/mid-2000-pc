/** Poser des fichiers dans un arbre qui n'est pas celui de cette page. */
import { createFileNode, createFolderNode, findChild, FsFileNode, FsFolderNode } from '@/common/fs';

const segmentsOf = (path: string): string[] => path.split('\\').slice(1);

/** Dossier de ce chemin, créé avec ses parents s'il le faut. */
export const folderAt = (root: FsFolderNode, path: string, now: number): FsFolderNode =>
  segmentsOf(path).reduce((parent, name) => {
    const found = findChild(parent, name);
    if (found?.type === 'folder') return found;
    const folder = createFolderNode(name, now);
    parent.children.push(folder);
    return folder;
  }, root);

export interface NewFile {
  path: string;
  content: string;
  dataUrl?: string;
}

/** Écrit un fichier ; celui qui y était laisse sa place. */
export const putFile = (root: FsFolderNode, { path, content, dataUrl }: NewFile, now: number): FsFileNode => {
  const segments = segmentsOf(path);
  const name = segments.pop()!;
  const folder = folderAt(root, ['C:', ...segments].join('\\'), now);
  const file = createFileNode(name, content, now, dataUrl);
  folder.children = [...folder.children.filter((node) => node.name.toLowerCase() !== name.toLowerCase()), file];
  return file;
};

export interface PlacedFile {
  path: string;
  file: FsFileNode;
  /** Lui, ou l'un de ses dossiers, est caché. */
  isHidden: boolean;
}

/** Tous les fichiers d'un dossier. */
export const filesIn = (folder: FsFolderNode, path = 'C:', isHidden = false): PlacedFile[] =>
  folder.children.flatMap((node): PlacedFile[] => {
    const own = `${path}\\${node.name}`;
    const hides = isHidden || node.hidden === true;
    return node.type === 'folder' ? filesIn(node, own, hides) : [{ path: own, file: node, isHidden: hides }];
  });
