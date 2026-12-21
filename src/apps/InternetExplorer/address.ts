/** Adresses : ce qui est tapé dans la barre, et ce que désigne un lien. */
import { extensionOf, FsError, normalizePath, useFsStore } from '@/common/fs';

export const HOME_URL = 'http://www.toile2000.pc/';
export const BLANK_URL = 'about:blank';

const searchUrl = (query: string): string => `${HOME_URL}recherche?q=${encodeURIComponent(query)}`;

const parse = (text: string, base?: string): string | null => {
  try {
    return new URL(text, base).href;
  } catch {
    return null;
  }
};

/** Chemin du disque virtuel désigné par une adresse `file:`, sinon `null`. */
export const pathOfUrl = (url: string): string | null => {
  if (!url.startsWith('file:')) return null;
  try {
    return normalizePath(decodeURIComponent(url.replace(/^file:\/*/, '').replace(/[?#].*$/, '')));
  } catch (error) {
    if (error instanceof FsError || error instanceof URIError) return null;
    throw error;
  }
};

export const urlOfPath = (path: string): string => `file:///${path.replace(/\\/g, '/').replace(/[ %?#]/g, encodeURIComponent)}`;

/**
 * Adresse complète d'une saisie : `toile2000.pc` prend `http://`, un chemin
 * devient `file:`, et des mots sans rapport avec une adresse sont cherchés.
 */
export const urlOfInput = (input: string): string => {
  const text = input.trim();
  if (text === '') return BLANK_URL;
  if (/^[a-z]:([\\/]|$)/i.test(text)) return urlOfPath(text);
  if (/^(about|res|https?|file|ftp|mailto):/i.test(text)) return parse(text) ?? text;
  const looksLikeAddress = !/\s/.test(text) && /^[\w-]+(\.[\w-]+)+([/?#:].*)?$/.test(text);
  return (looksLikeAddress && parse(`http://${text}`)) || searchUrl(text);
};

/** Adresse d'un lien ou d'un formulaire de la page `base`. */
export const resolveLink = (href: string, base: string): string => {
  if (base.startsWith('about:')) return urlOfInput(href);
  return parse(href, base) ?? href;
};

/** Raccourcis Internet (`.url`) de Windows. */
export const shortcutContent = (url: string): string => `[InternetShortcut]\r\nURL=${url}\r\n`;

export const readShortcut = (path: string): string | null => {
  const fs = useFsStore.getState();
  if (extensionOf(path) !== 'url' || !fs.exists(path)) return null;
  return fs.readFile(path).match(/^URL=(.+)$/m)?.[1].trim() ?? null;
};
