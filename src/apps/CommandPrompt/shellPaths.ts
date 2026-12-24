/** Chemins et motifs tels que les comprend l'Invite de commandes. */
import { childPath, getBaseName, getParentPath, normalizePath, useFsStore } from '@/common/fs';

const toPath = (volume: string, below: string): string | null => {
  // Remonter au-dessus de la racine y reste.
  const segments: string[] = [];
  for (const segment of below.split('\\')) {
    if (segment === '..') segments.pop();
    else if (segment !== '' && segment !== '.') segments.push(segment);
  }
  try {
    return normalizePath(`${volume}\\${segments.join('\\')}`);
  } catch {
    return null;
  }
};

/** Chemin absolu de `path`, vu depuis `cwd` ; `null` s'il est invalide ou sur un lecteur inconnu. */
export const resolvePath = (cwd: string, path: string): string | null => {
  const text = path.replace(/\//g, '\\');
  // « \\SALON\Partage\.. » reste dans le partage.
  const [, share, below] = text.match(/^(\\\\[^\\]+\\[^\\]+)(.*)$/) ?? [];
  if (share) return toPath(share, below);
  // « C: » seul désigne le dossier courant du lecteur, « C:nom » un fichier de ce dossier ;
  // vu d'un autre lecteur, la racine.
  const isHere = text.slice(0, 2).toLowerCase() === cwd.slice(0, 2).toLowerCase();
  const relative = /^[a-z]:(?!\\)/i.test(text) ? (isHere ? text.slice(2) : `${text.slice(0, 2)}\\${text.slice(2)}`) : text;
  const isAbsolute = /^([a-z]:)?\\/i.test(relative);
  const full = isAbsolute ? relative : `${cwd}\\${relative}`;
  const drive = full.match(/^[a-z]:/i)?.[0] ?? cwd.slice(0, 2);
  return toPath(drive, full.replace(/^[a-z]:/i, ''));
};

/** Découpe des arguments, les guillemets protégeant les espaces. */
export const splitArguments = (text: string): string[] =>
  (text.match(/"[^"]*"?|[^\s"]+/g) ?? []).map((part) => part.replace(/"/g, ''));

/** `*.txt`, `note?.*` → expression régulière. `*.*` vaut `*`, comme sous Windows. */
export const wildcard = (pattern: string): RegExp => {
  const escaped = (pattern === '*.*' ? '*' : pattern)
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`, 'i');
};

export const hasWildcard = (path: string): boolean => /[*?]/.test(path);

/** Chemin écrit comme sur le disque : `c:\windows` → `C:\WINDOWS`. */
const realCase = (path: string): string => {
  const parent = getParentPath(path);
  if (parent === null) return path;
  const folder = realCase(parent);
  const name = getBaseName(path);
  const entry = useFsStore.getState().readDir(folder).find((child) => child.name.toLowerCase() === name.toLowerCase());
  return childPath(folder, entry?.name ?? name);
};

/** Fichiers et dossiers existants que désigne un chemin, jokers compris. */
export const matchPaths = (cwd: string, path: string): string[] => {
  const target = resolvePath(cwd, path);
  if (target === null) return [];
  const fs = useFsStore.getState();
  if (!hasWildcard(path)) return fs.exists(target) ? [realCase(target)] : [];
  const parent = getParentPath(target);
  if (parent === null || fs.stat(parent)?.type !== 'folder') return [];
  const pattern = wildcard(getBaseName(target));
  return fs.readDir(parent).filter(({ name }) => pattern.test(name)).map((entry) => entry.path);
};
