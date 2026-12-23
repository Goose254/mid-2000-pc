import { fileKind, useFsStore } from '@/common/fs';
import { imageSource } from '@/common/wallpapers';
import { folderLook } from './model';

const MAX_PICTURES = 4;

/** Images montrées sur la miniature d'un dossier : celle choisie dans « Personnaliser », ou les quatre premières. */
export const folderPictures = (path: string): string[] => {
  const fs = useFsStore.getState();
  const chosen = folderLook(path)?.picture;
  if (chosen && fs.exists(chosen)) return [imageSource(chosen)].flatMap((source) => source ?? []);
  if (!fs.exists(path)) return [];
  return fs
    .readDir(path)
    .filter((entry) => entry.type === 'file' && !entry.hidden && fileKind(entry.name) === 'image')
    .slice(0, MAX_PICTURES)
    .flatMap((entry) => imageSource(entry.path) ?? []);
};
