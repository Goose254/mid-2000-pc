/** Favoris : des raccourcis `.url` dans le dossier « Favoris » de l'utilisateur. */
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { childPath, extensionOf, FsDirEntry, useFsStore } from '@/common/fs';
import { tried } from '@/common/tips/triedStore';
import { readShortcut, shortcutContent } from './address';

export interface Favorite {
  path: string;
  name: string;
  /** Absente pour un dossier. */
  url?: string;
  children?: Favorite[];
}

const readFolder = (path: string): Favorite[] => {
  const fs = useFsStore.getState();
  if (!fs.exists(path)) return [];
  return fs.readDir(path).flatMap((entry: FsDirEntry): Favorite[] => {
    if (entry.type === 'folder') return [{ path: entry.path, name: entry.name, children: readFolder(entry.path) }];
    const url = readShortcut(entry.path);
    return url && extensionOf(entry.name) === 'url' ? [{ path: entry.path, name: entry.name.slice(0, -4), url }] : [];
  });
};

export const listFavorites = (): Favorite[] => readFolder(SPECIAL_PATHS.favoris);

/** Titre de page, ou adresse d'une page qui n'en a pas, devenu nom de fichier. */
export const favoriteName = (title: string): string => title.replace(/^https?:\/\//, '').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

export const addFavorite = (name: string, url: string): void => {
  const fs = useFsStore.getState();
  if (!fs.exists(SPECIAL_PATHS.favoris)) fs.mkdir(SPECIAL_PATHS.favoris, { recursive: true });
  fs.writeFile(childPath(SPECIAL_PATHS.favoris, `${favoriteName(name)}.url`), shortcutContent(url));
  tried('ajouter-favori');
};
