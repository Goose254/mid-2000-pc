/** Recherche de fichiers sur le disque virtuel. */
import { wildcard } from '@/apps/CommandPrompt/shellPaths';
import { extensionOf, fileKind, FsDirEntry, shownText, useFsStore } from '@/common/fs';
import { systemNow } from '@/common/utils/systemClock';
import type { SearchQuery } from './locations';

const DAY = 24 * 60 * 60 * 1000;
const AGES = { any: Infinity, week: 7 * DAY, month: 31 * DAY, year: 366 * DAY };

const DOCUMENTS = ['txt', 'rtf', 'doc', 'wri', 'csv', 'htm', 'html'];

const isOfKind = (entry: FsDirEntry, kinds: SearchQuery['kinds']): boolean => {
  if (!kinds) return true;
  if (entry.type === 'folder') return false;
  const kind = fileKind(entry.name);
  return (
    (kinds.includes('pictures') && kind === 'image') ||
    (kinds.includes('music') && kind === 'audio') ||
    (kinds.includes('documents') && DOCUMENTS.includes(extensionOf(entry.name)))
  );
};

/** Sans joker, un morceau du nom suffit ; plusieurs motifs se séparent par `;` ou `,`. */
const nameMatcher = (text: string): ((name: string) => boolean) => {
  const patterns = text.split(/[;,]/).map((part) => part.trim()).filter(Boolean);
  if (patterns.length === 0) return () => true;
  const tests = patterns.map((pattern) => wildcard(/[*?]/.test(pattern) ? pattern : `*${pattern}*`));
  return (name) => tests.some((test) => test.test(name));
};

/** Entrées de `folder` et de ses sous-dossiers qui répondent à la recherche. */
export const searchFiles = (query: SearchQuery, showHidden: boolean): FsDirEntry[] => {
  const fs = useFsStore.getState();
  if (!fs.exists(query.folder)) return [];
  const matchesName = nameMatcher(query.name);
  const text = query.text.trim().toLowerCase();
  const oldest = systemNow() - AGES[query.modified];
  const found: FsDirEntry[] = [];

  const visit = (folder: string) => {
    for (const entry of fs.readDir(folder)) {
      if (entry.hidden && !showHidden) continue;
      const hasText = text === '' || (entry.type === 'file' && shownText(fs.readFile(entry.path)).toLowerCase().includes(text));
      if (hasText && matchesName(entry.name) && isOfKind(entry, query.kinds) && entry.modifiedAt >= oldest) found.push(entry);
      if (entry.type === 'folder') visit(entry.path);
    }
  };
  visit(query.folder);
  return found;
};
