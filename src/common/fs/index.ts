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
  FolderLook,
  FolderTemplate,
  FsMedium,
  MediumKind,
  TrashItem,
  PersistedFs,
} from './types';
export { FsError } from './errors';
export type { FsErrorCode } from './errors';
export {
  DRIVE,
  isRoot,
  rootOf,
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
export type { DriveLetter } from './paths';
export { DRIVE_OF, isRecordable, isRemovable, isValidLabel, mediumIn, occupiedBytes, pendingFiles, volumeRoot } from './media';
export { cloneNode, createFileNode, createFolderNode, findChild, resolveNode } from './tree';
export { compressedName } from './media';
export { BOOT_INI, restoreSystemFiles, SYSTEM32 } from './systemFiles';
export { createInitialFs } from './persistence';
export { AUDIO_EXTENSIONS, extensionOf, fileKind, IMAGE_EXTENSIONS, TEXT_EXTENSIONS } from './fileTypes';
export type { FileKind } from './fileTypes';
export { flushFs, FS_STORAGE_KEY, openDisk } from './persistence';
export { useFsStore } from './fsStore';
export type { FsState } from './fsStore';
