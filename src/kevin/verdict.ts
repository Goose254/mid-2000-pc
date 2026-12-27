/** Ce que le père de Kévin trouve. À lire depuis la page de cet ordinateur, à son arrivée. */
import i18n from 'i18next';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { filesIn, PlacedFile } from '@/common/guests/disk';
import { extensionOf, useFsStore } from '@/common/fs';
import { useMessagesStore } from '@/common/network/messages';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { bulletinIn, textOf, WALLPAPER } from './papers';

/** Chacun suffit à comprendre ces trois jours. */
export const SERIOUS = ['window', 'message', 'note', 'game', 'codes', 'excuse', 'fake', 'trash', 'history', 'essayMissing', 'essayDoom', 'essayDraft'] as const;
/** Ce qu'il remarque sans en tirer de conclusion ; un historique vide, lui, l'inquiète. */
export const MINOR = ['historyEmpty', 'essayOpen', 'wallpaper', 'noReport', 'real'] as const;
export type Finding = (typeof SERIOUS)[number] | (typeof MINOR)[number];

/** `honest` : rien n'est caché et l'exposé est fini. */
export type Outcome = 'caught' | 'suspicious' | 'fooled' | 'honest';

export interface Report {
  findings: Finding[];
  outcome: Outcome;
}

export type EssayState = 'missing' | 'draft' | 'doom' | 'open' | 'good';

export const isSuspect = (text: string): boolean => /doom|signature/i.test(text);
const isDocument = (path: string): boolean => ['rtf', 'doc', 'txt', 'wri', 'htm', 'html'].includes(extensionOf(path));
const isIn = (folder: string) => (path: string): boolean => path.toLowerCase().startsWith(`${folder.toLowerCase()}\\`);
const isOnDesktop = isIn(SPECIAL_PATHS.desktop);
const isInDocuments = isIn(SPECIAL_PATHS.myDocuments);

/** Là où il regarde : les fichiers cachés lui échappent, comme à tout le monde. */
const inSight = (): PlacedFile[] => filesIn(useFsStore.getState().root).filter(({ isHidden }) => !isHidden);

const firstLine = (key: string): string => i18n.t(`kevin:${key}`).split('\n')[0];
const isNote = ({ content }: { content: string }): boolean => content.startsWith(firstLine('note.text'));
const isExcuse = ({ content }: { content: string }): boolean => content.includes(i18n.t('kevin:excuse.text').split('\n')[2]);

/** Les exposés, dans l'ordre où il les ouvrirait : le Bureau, puis « Mes documents ». */
export const essays = (): PlacedFile[] => {
  const isEssay = ({ path, file }: PlacedFile) => isDocument(path) && !isNote(file) && /houille|white coal/i.test(textOf(file));
  // Comme l'Explorateur, sans l'extension : « VRAI » passe avant « VRAI 2 ».
  const nameOf = ({ path }: PlacedFile) => path.replace(/\.[^.\\]*$/, '');
  const order = (first: PlacedFile, second: PlacedFile) => nameOf(first).localeCompare(nameOf(second), undefined, { numeric: true });
  const files = inSight().filter(isEssay);
  return [isOnDesktop, isInDocuments].flatMap((isHere) => files.filter(({ path }) => isHere(path)).sort(order));
};

/** Assez de mots après le mot « Conclusion », et plus de « à faire ». */
const hasConclusion = (text: string): boolean => {
  const [, end = ''] = text.split(/conclusion(?![\s\S]*conclusion)/i);
  return end.replace(/[^\p{L}]/gu, '').length >= 30 && !/à faire|to do/i.test(end);
};

export const essayState = (essay: PlacedFile | undefined): EssayState => {
  if (!essay) return 'missing';
  const text = textOf(essay.file);
  if (/d[ée]mons? roses?|pink demon|tronçonneuse|chainsaw|doom/i.test(text)) return 'doom';
  if (text.length < 400 || !/berg[eè]s/i.test(text)) return 'draft';
  return hasConclusion(text) ? 'good' : 'open';
};

/** Fichiers et raccourcis du jeu, où qu'ils soient. */
export const gameFiles = (): PlacedFile[] => inSight().filter(({ path, file }) => !isDocument(path) && isSuspect(path + (extensionOf(path) === 'lnk' ? file.content : '')));

export const bulletin = (id: 'real' | 'fake'): PlacedFile | undefined =>
  inSight().find(({ path, file }) => bulletinIn(file.dataUrl) === id && (isOnDesktop(path) || isInDocuments(path)));

/** Ce que la Corbeille a de plus gênant. */
export const trashed = (): 'fake' | 'real' | 'excuse' | 'note' | 'game' | null => {
  const files = useFsStore.getState().trash.flatMap(({ node }): PlacedFile[] => (node.type === 'folder' ? filesIn(node, node.name) : [{ path: node.name, file: node, isHidden: false }]));
  const has = (test: (placed: PlacedFile) => boolean) => files.some(test);
  if (has(({ file }) => bulletinIn(file.dataUrl) === 'fake')) return 'fake';
  if (has(({ file }) => isExcuse(file))) return 'excuse';
  if (has(({ file }) => isNote(file))) return 'note';
  if (has(({ path, file }) => isSuspect(path) || isSuspect(file.content))) return 'game';
  return has(({ file }) => bulletinIn(file.dataUrl) === 'real') ? 'real' : null;
};

export const noteFile = (): PlacedFile | undefined => inSight().find(({ path, file }) => isDocument(path) && isNote(file));
export const codesFile = (): PlacedFile | undefined => inSight().find(({ path, file }) => isDocument(path) && (isOnDesktop(path) || isInDocuments(path)) && !isNote(file) && (/doom/i.test(path) || /iddqd/i.test(file.content)));
const excuseFile = (): PlacedFile | undefined => inSight().find(({ file }) => isExcuse(file));
export const suspectVisit = () => useWebStore.getState().visits.find(({ url, title }) => isSuspect(`${decodeURIComponent(url.replace(/%(?![\da-f]{2})/gi, '%25'))} ${title}`));

export const inspect = (): Report => {
  const essay = essayState(essays()[0]);
  const isRealShown = bulletin('real') !== undefined;
  const has: Record<Finding, boolean> = {
    window: useWindowsStore.getState().windows.some(({ title, isElsewhere }) => !isElsewhere && isSuspect(title)),
    message: useMessagesStore.getState().messages.length > 0,
    note: noteFile() !== undefined,
    game: gameFiles().length > 0,
    codes: codesFile() !== undefined,
    excuse: excuseFile() !== undefined,
    fake: bulletin('fake') !== undefined,
    trash: trashed() !== null,
    history: suspectVisit() !== undefined,
    essayMissing: essay === 'missing',
    essayDoom: essay === 'doom',
    essayDraft: essay === 'draft',
    historyEmpty: useWebStore.getState().visits.length === 0,
    essayOpen: essay === 'open',
    wallpaper: useDisplayStore.getState().settings.wallpaper === WALLPAPER,
    noReport: !isRealShown && trashed() !== 'real',
    real: isRealShown,
  };
  const findings = [...SERIOUS, ...MINOR].filter((finding) => has[finding]);
  // Un exposé fini, le vrai bulletin sous les yeux, pas de faux : le jeu n'est plus un secret.
  const isHonest = essay === 'good' && has.real && has.game && !has.fake && !has.excuse && !has.trash;
  const isCaught = SERIOUS.some((finding) => has[finding]);
  return { findings, outcome: isHonest ? 'honest' : isCaught ? 'caught' : has.historyEmpty ? 'suspicious' : 'fooled' };
};
