/**
 * Point d'entrée public du socle de système de fichiers virtuel.
 *
 * Les couches supérieures (Explorateur, Bloc-notes, Paint…) importent depuis
 * `@/common/fs` — jamais les fichiers internes directement.
 */
export type {
  FsNode,
  FsNodeType,
  FsFileNode,
  FsFolderNode,
  FsDirEntry,
  FsStat,
  FsAttributes,
  TrashItem,
  PersistedFs,
} from './types';
export { FsError } from './errors';
export type { FsErrorCode } from './errors';
export {
  DRIVE,
  SEPARATOR,
  ROOT_PATH,
  normalizePath,
  splitPath,
  joinSegments,
  getParentPath,
  getBaseName,
  childPath,
  isSameOrDescendant,
  isValidName,
} from './paths';
export { resolveNode } from './tree';
export { AUDIO_EXTENSIONS, extensionOf, fileKind, IMAGE_EXTENSIONS, TEXT_EXTENSIONS } from './fileTypes';
export type { FileKind } from './fileTypes';
export { FS_STORAGE_KEY } from './persistence';
export { useFsStore } from './fsStore';
export type { FsState } from './fsStore';
