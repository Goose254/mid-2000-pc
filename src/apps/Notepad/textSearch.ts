/** Recherche dans un texte (fonctions pures, testables sans interface). */

export interface SearchOptions {
  query: string;
  matchCase: boolean;
  direction: 'up' | 'down';
}

/**
 * Prochaine occurrence à partir de la sélection : après elle vers le bas, avant
 * elle vers le haut. Retourne -1 au bout du texte (le Bloc-notes ne boucle pas).
 */
export const findNext = (
  text: string,
  { query, matchCase, direction }: SearchOptions,
  selectionStart: number,
  selectionEnd: number
): number => {
  if (query === '') return -1;
  const haystack = matchCase ? text : text.toLowerCase();
  const needle = matchCase ? query : query.toLowerCase();
  if (direction === 'down') return haystack.indexOf(needle, selectionEnd);
  return selectionStart === 0 ? -1 : haystack.lastIndexOf(needle, selectionStart - 1);
};

/** Remplace toutes les occurrences ; le texte remplacé n'est pas relu. */
export const replaceAll = (text: string, query: string, replacement: string, matchCase: boolean): string => {
  if (query === '') return text;
  const pattern = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(pattern, matchCase ? 'g' : 'gi'), () => replacement);
};

/** Ligne et colonne (à partir de 1) d'une position dans le texte. */
export const caretPosition = (text: string, offset: number): { line: number; column: number } => {
  const before = text.slice(0, offset);
  return { line: before.split('\n').length, column: offset - before.lastIndexOf('\n') };
};

/** Début d'une ligne (à partir de 1), ou `null` si le texte est plus court. */
export const lineStart = (text: string, line: number): number | null => {
  const lines = text.split('\n');
  if (!Number.isInteger(line) || line < 1 || line > lines.length) return null;
  return lines.slice(0, line - 1).reduce((offset, current) => offset + current.length + 1, 0);
};
