/**
 * Fonctions PURES de normalisation et de manipulation de chemins « façon
 * Windows » (séparateur `\`, lecteur `C:` ou partage `\\SALON\SharedDocs`). Aucune dépendance au store : ces
 * helpers sont directement testables.
 */
import { FsError } from './errors';

/** Disquette, disque dur, CD et clé USB. */
export type DriveLetter = 'A:' | 'C:' | 'D:' | 'E:';
export const DRIVES: readonly DriveLetter[] = ['A:', 'C:', 'D:', 'E:'];
/** Lettres que l'on donne à un dossier partagé (« Connecter un lecteur réseau »), dans l'ordre où Windows les propose. */
const NETWORK_LETTERS = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P', 'O', 'N', 'M', 'L', 'K', 'J', 'I', 'H', 'G', 'F'] as const;
export type NetworkLetter = `${(typeof NETWORK_LETTERS)[number]}:`;
export const NETWORK_DRIVES = NETWORK_LETTERS.map((letter): NetworkLetter => `${letter}:`);
/** Racine d'un partage : `\\ordinateur\partage`. */
export type ShareRoot = `\\\\${string}`;
/** Ce qui peut commencer un chemin. */
export type Volume = DriveLetter | NetworkLetter | ShareRoot;
/** Le disque dur, où tout se trouve d'ordinaire. */
export const DRIVE: DriveLetter = 'C:';
/** Séparateur de chemin Windows. */
export const SEPARATOR = '\\';
/** Racine normalisée du lecteur (`C:\`). */
export const ROOT_PATH = `${DRIVE}${SEPARATOR}`;

/** Caractères interdits dans un nom de fichier / dossier (comme sous Windows). */
const INVALID_NAME_CHARS = /[\\/:*?"<>|]/;

interface SplitPath {
  /** Lecteur normalisé, ex. `C:`, ou partage du réseau. */
  drive: Volume;
  /** Segments normalisés, ex. `['WINDOWS', 'system32']`. */
  segments: string[];
}

/**
 * Découpe et valide un chemin. Accepte les séparateurs `\` et `/`, exige un
 * lecteur (`C:`), un partage (`\\SALON\SharedDocs`) ou un chemin racine (`\...`, rattaché au lecteur par défaut).
 * Résout `.` et `..`. Lève `FsError('EINVAL')` sur chemin invalide.
 */
export const splitPath = (input: string): SplitPath => {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new FsError('EINVAL', 'Chemin vide ou invalide', input);
  }

  // Uniformise les séparateurs vers `\`.
  const unified = input.trim().replace(/\//g, SEPARATOR);

  let rest = unified;
  let drive: Volume = DRIVE;

  const shareMatch = /^\\\\([^\\]+)\\+([^\\]+)(.*)$/.exec(unified);
  const driveMatch = /^([A-Za-z]):(.*)$/.exec(unified);
  if (shareMatch) {
    // Le nom NetBIOS d'un ordinateur s'écrit en capitales.
    drive = `\\\\${shareMatch[1].toUpperCase()}\\${shareMatch[2]}`;
    rest = shareMatch[3];
  } else if (driveMatch) {
    const known = [...DRIVES, ...NETWORK_DRIVES].find((letter) => letter[0] === driveMatch[1].toUpperCase());
    if (!known) throw new FsError('EINVAL', `Lecteur inconnu : ${driveMatch[1]}:`, input);
    drive = known;
    rest = driveMatch[2];
  } else if (!rest.startsWith(SEPARATOR) || rest.startsWith(SEPARATOR.repeat(2))) {
    // Ni lecteur ni racine, ou un ordinateur sans partage.
    throw new FsError('EINVAL', `Chemin non absolu : ${input}`, input);
  }

  const rawSegments = rest.split(SEPARATOR).filter((segment) => segment.length > 0);

  const segments: string[] = [];
  for (const segment of rawSegments) {
    if (segment === '.') continue;
    if (segment === '..') {
      if (segments.length === 0) {
        throw new FsError('EINVAL', `Remontée au-delà de la racine : ${input}`, input);
      }
      segments.pop();
      continue;
    }
    segments.push(segment);
  }

  return { drive, segments };
};

/** Le chemin commence-t-il par le nom d'un ordinateur ? */
export const isNetworkPath = (input: string): boolean => /^[\\/]{2}[^\\/]/.test(input.trim());

/** Recompose un chemin normalisé à partir de segments (racine = `C:\`, ou `\\SALON\SharedDocs`). */
export const joinSegments = (segments: string[], drive: Volume = DRIVE): string =>
  drive.startsWith(SEPARATOR) && segments.length === 0 ? drive : `${drive}${SEPARATOR}${segments.join(SEPARATOR)}`;

/** Normalise un chemin en forme canonique (`C:\Foo\Bar`, racine = `C:\`). */
export const normalizePath = (input: string): string => {
  const { drive, segments } = splitPath(input);
  return joinSegments(segments, drive);
};

/** Racine du lecteur qui porte un chemin (`A:\\`). */
export const rootOf = (input: string): string => joinSegments([], splitPath(input).drive);

/** Le chemin désigne-t-il la racine d'un lecteur ? */
export const isRoot = (input: string): boolean => splitPath(input).segments.length === 0;

/** Chemin du dossier parent, ou `null` si `input` désigne la racine. */
export const getParentPath = (input: string): string | null => {
  const { drive, segments } = splitPath(input);
  if (segments.length === 0) return null;
  return joinSegments(segments.slice(0, -1), drive);
};

/** Dernier segment (nom de fichier / dossier), chaîne vide pour la racine. */
export const getBaseName = (input: string): string => {
  const { segments } = splitPath(input);
  return segments.length === 0 ? '' : segments[segments.length - 1];
};

/** Concatène un dossier parent et un nom d'enfant, en forme normalisée. */
export const childPath = (parent: string, name: string): string => {
  const { drive, segments } = splitPath(parent);
  return joinSegments([...segments, name], drive);
};

/** Vrai si `candidate` est identique à `ancestor` ou l'un de ses descendants. */
export const isSameOrDescendant = (ancestor: string, candidate: string): boolean => {
  const a = normalizePath(ancestor).toLowerCase();
  const c = normalizePath(candidate).toLowerCase();
  if (c === a) return true;
  const prefix = a.endsWith(SEPARATOR) ? a : `${a}${SEPARATOR}`;
  return c.startsWith(prefix);
};

/** Vrai si `name` est un nom de fichier / dossier valide. */
export const isValidName = (name: string): boolean =>
  name.length > 0 && name !== '.' && name !== '..' && !INVALID_NAME_CHARS.test(name);

/** Lève `FsError('EINVAL')` si `name` n'est pas un nom valide. */
export const assertValidName = (name: string): void => {
  if (!isValidName(name)) {
    throw new FsError('EINVAL', `Nom invalide : "${name}"`, name);
  }
};
