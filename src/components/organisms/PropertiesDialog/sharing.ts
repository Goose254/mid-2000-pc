/** Ce que règle l'onglet « Partage ». */
import i18n from 'i18next';
import { isArchive, isDriveRoot } from '@/apps/Explorer/model';
import { FolderShare, FsError, getBaseName, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { useSecurityStore } from '@/common/stores/securityStore';
import { tried } from '@/common/tips/triedStore';

export interface SharingDraft extends FolderShare {
  isShared: boolean;
}

/** Seul le disque dur se partage : disquettes et CD vont et viennent. */
export const canShare = (path: string): boolean => /^c:/i.test(path) && !isArchive(path);

/** Dossiers que Windows ne laisse pas partager. */
export const isUsedByWindows = (path: string): boolean => /^c:\\(windows|program files|documents and settings$)/i.test(path);

export const sharingOf = (path: string): SharingDraft => {
  const node = useFsStore.getState().node(path);
  const share = node?.type === 'folder' ? node.share : undefined;
  return { isShared: share !== undefined, name: share?.name ?? (isDriveRoot(path) ? 'C' : getBaseName(path)), isWritable: share?.isWritable ?? false };
};

/** Partage, ou cesse de partager ; rend le message d'erreur, ou `null`. */
export const applySharing = (path: string, { isShared, name, isWritable }: SharingDraft): string | null => {
  const label = name.trim();
  if (isShared && (label === '' || /[\\/:*?"<>|+[\];=,]/.test(label))) return i18n.t('Explorer:sharing.badName');
  try {
    useFsStore.getState().setShare(path, isShared ? { name: label, isWritable } : null);
    if (isShared) tried('partager-un-dossier');
  } catch (error) {
    if (error instanceof FsError && error.code === 'EEXIST') return i18n.t('Explorer:sharing.usedName');
    return fsErrorMessage(error);
  }
  // Comme le vrai, le premier partage ouvre la porte du pare-feu.
  const { settings, change } = useSecurityStore.getState();
  if (isShared && !settings.exceptions.fileSharing) change({ exceptions: { ...settings.exceptions, fileSharing: true } });
  return null;
};
