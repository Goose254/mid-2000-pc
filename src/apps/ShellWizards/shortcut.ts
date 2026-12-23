/** Ce que vise un nouveau raccourci, d'après ce qu'on a tapé. */
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { findAppByCommand, getAppName } from '@/apps/registry';
import { childPath, getBaseName, isRoot, normalizePath, useFsStore } from '@/common/fs';
import { expandVariables } from '@/components/organisms/RunDialog/runCommand';

export interface ShortcutTarget {
  /** Contenu du fichier `.lnk` : un chemin ou une adresse Web. */
  target: string;
  /** Nom proposé. */
  name: string;
}

const existing = (path: string): string | null => {
  try {
    return useFsStore.getState().exists(path) ? normalizePath(path) : null;
  } catch {
    return null;
  }
};

/** `null` si rien ne correspond : « Le fichier ... est introuvable ». */
export const findTarget = (typed: string): ShortcutTarget | null => {
  const location = expandVariables(typed.trim().replace(/^"(.*)"$/, '$1'));
  if (location === '') return null;
  if (/^(https?:\/\/|www\.)\S+$/i.test(location)) {
    return { target: location, name: location.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '') };
  }
  const isPath = /^[a-z]:/i.test(location);
  const path = isPath
    ? existing(location)
    : ['C:\\WINDOWS\\system32', 'C:\\WINDOWS'].flatMap((folder) => [location, `${location}.exe`].map((name) => existing(childPath(folder, name)))).find(Boolean);
  if (!path) return null;
  const app = /\.exe$/i.test(path) ? findAppByCommand(getBaseName(path)) : undefined;
  return { target: path, name: app ? getAppName(app) : isRoot(path) ? path.slice(0, 1) : getBaseName(path).replace(/\.[^.]+$/, '') };
};

/** Écrit le raccourci, à la place d'un homonyme s'il y en a un. Lève une `FsError`. */
export const writeShortcut = (dir: string, name: string, target: string): void =>
  useFsStore.getState().writeFile(shortcutPath(dir, name), target);

export const shortcutPath = (dir: string, name: string): string => childPath(dir || SPECIAL_PATHS.desktop, `${name.trim()}.lnk`);
