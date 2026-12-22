/** Pages de l'Album, et fichiers .clp. */

/** Ce que peut contenir le Presse-papiers de la simulation. */
export type Content = { kind: 'text'; text: string } | { kind: 'image'; url: string } | { kind: 'files'; paths: string[] };

export interface Page {
  name: string;
  content: Content;
  isShared: boolean;
}

/** L'Album de Windows n'a pas plus de 127 pages ; la place du navigateur est comptée elle aussi. */
export const MAX_PAGES = 127;
export const MAX_SIZE = 2_000_000;

const sizeOf = (content: Content): number => {
  if (content.kind === 'text') return content.text.length;
  return content.kind === 'image' ? content.url.length : content.paths.join().length;
};

/** Le nom sert dans des chemins de partage : `=`, `,` et `\` y sont interdits. */
export const isValidPageName = (name: string): boolean => name.trim() !== '' && !/[=,\\]/.test(name);

/** Windows ne distingue pas les majuscules. */
const isNamed = (name: string) => (page: Page) => page.name.toLowerCase() === name.trim().toLowerCase();

export const findPage = (pages: Page[], name: string): Page | undefined => pages.find(isNamed(name));

/** Colle dans une page, neuve ou déjà là ; `null` si l'Album est plein. */
export const pasteInto = (pages: Page[], name: string, content: Content): Page[] | null => {
  const exists = findPage(pages, name) !== undefined;
  const next = exists
    ? pages.map((page) => (isNamed(name)(page) ? { ...page, content } : page))
    : [...pages, { name: name.trim(), content, isShared: false }].sort((a, b) => a.name.localeCompare(b.name));
  const size = next.reduce((total, page) => total + sizeOf(page.content), 0);
  return next.length > MAX_PAGES || size > MAX_SIZE ? null : next;
};

/** Texte lisible d'un contenu ; une image n'en a pas. */
export const textOf = (content: Content): string => {
  if (content.kind === 'text') return content.text;
  return content.kind === 'files' ? content.paths.join('\n') : '';
};

const FILES_HEADER = '[FileNameW]\n';

/** Fichier .clp du disque virtuel : du texte, et l'image à part. */
export const formatClip = (content: Content): { text: string; image?: string } => {
  if (content.kind === 'image') return { text: '', image: content.url };
  return { text: (content.kind === 'files' ? FILES_HEADER : '') + textOf(content) };
};

export const parseClip = (text: string, image: string | null): Content => {
  if (image) return { kind: 'image', url: image };
  if (text.startsWith(FILES_HEADER)) return { kind: 'files', paths: text.slice(FILES_HEADER.length).split('\n') };
  return { kind: 'text', text };
};
