/** Ce que fait le père de Kévin devant l'écran. Il ouvre les vrais menus ; ce qu'il en pense était déjà décidé en entrant. */
import i18n from 'i18next';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { openPath } from '@/apps/openPath';
import { extensionOf, getParentPath } from '@/common/fs';
import { useMessagesStore } from '@/common/network/messages';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { bulletin, codesFile, essays, essayState, EssayState, gameFiles, isSuspect, noteFile, Report, suspectVisit, trashed } from '../verdict';
import type { Hand } from './hand';

export type Say = (key: string, values?: Record<string, unknown>) => Promise<void>;

const ESSAY_LINES: Record<EssayState, string> = { missing: 'essayMissing', draft: 'essayDraft', doom: 'essayDoom', open: 'essayOpen', good: 'essayGood' };
const TRASH_LINES = { fake: 'trashFake', real: 'trashReal', excuse: 'trashExcuse', note: 'trashNote', game: 'trashGame' };

const all = (selector: string, within: ParentNode = document): HTMLElement[] => [...within.querySelectorAll<HTMLElement>(selector)];
const same = (first: string | undefined, second: string): boolean => first?.toLowerCase() === second.toLowerCase();
const desktopIcon = (id: string) => all('[data-icon-id]').find(({ dataset }) => same(dataset.iconId, id));
const fileIcon = (path: string) => desktopIcon(`file:${path}`);
const frameOf = (windowId: string) => all('[data-window-id]').find(({ dataset }) => dataset.windowId === windowId);
const itemIn = (windowId: string, key: string) => all('[data-itemkey]', frameOf(windowId) ?? document.createElement('div')).find(({ dataset }) => same(dataset.itemkey, key));
/** Une entrée de menu visible : un sous-menu met un instant à s'ouvrir. */
const menuItem = (test: (label: string) => boolean) => all('[role="menuitem"]').find((item) => item.checkVisibility({ visibilityProperty: true }) && test(item.querySelector(':scope > [class*="label"]')?.textContent ?? ''));
const windowIds = () => useWindowsStore.getState().windows.map(({ id }) => id);

/** Tout ce qu'il regarde, dans l'ordre. Un geste qui rate ne l'arrête pas : il passe au suivant. */
export const lookAround = async ({ findings }: Report, hand: Hand, say: Say): Promise<void> => {
  const { click, doubleClick, moveTo, until, wait } = hand;
  const has = (finding: Report['findings'][number]) => findings.includes(finding);

  /** Fait un geste, et rend la fenêtre qui s'est ouverte. */
  const opening = async (gesture: () => Promise<void> | void): Promise<string | null> => {
    const before = windowIds();
    await gesture();
    const id = await until(() => windowIds().find((candidate) => !before.includes(candidate)));
    if (id) await until(() => frameOf(id), 1500);
    await wait(350);
    return id;
  };
  /** Par l'icône si elle est à l'écran ; sinon, la fenêtre s'ouvre sans qu'on voie comment. */
  const openIcon = (icon: HTMLElement | undefined, path: string) => opening(() => (icon ? doubleClick(icon.querySelector('img') ?? icon) : void openPath(path)));
  const close = async (id: string | null) => {
    const button = id && all('button', frameOf(id)).find((candidate) => candidate.getAttribute('aria-label') === i18n.t('common:appContextMenu.close'));
    if (button) await click(button);
  };
  const openDocuments = () => openIcon(desktopIcon('my-documents'), SPECIAL_PATHS.myDocuments);
  /** Ouvre un document depuis le Bureau ou depuis le dossier déjà à l'écran. */
  const openFile = (path: string, folder: string | null) => openIcon(fileIcon(path) ?? (folder ? itemIn(folder, path) : undefined), path);

  const readMessages = async () => {
    for (let [message] = useMessagesStore.getState().messages; message; [message] = useMessagesStore.getState().messages) {
      const button = await until(() => all('[data-autofocus]').at(-1), 1500);
      await say('message', { text: message.text });
      if (button) await click(button);
      // Une fenêtre passée devant ne le retient pas.
      if (useMessagesStore.getState().messages[0] === message) useMessagesStore.getState().dismiss();
    }
  };
  const clearScreen = async () => {
    const isBusy = () => useWindowsStore.getState().windows.some(({ isMinimized, isElsewhere }) => !isMinimized && !isElsewhere);
    if (!isBusy()) return;
    if (has('window')) await say('window');
    const button = all('button').find((candidate) => candidate.getAttribute('aria-label') === i18n.t('common:taskbar.showDesktop'));
    if (button) await click(button);
    if (isBusy()) useWindowsStore.getState().toggleDesktop();
    await wait(400);
  };
  const readNote = async () => {
    const note = noteFile();
    if (!note) return;
    await say('note');
    const id = await openFile(note.path, null);
    await say('noteRead');
    await close(id);
  };
  const openTrash = async () => {
    const icon = desktopIcon('recycle-bin');
    if (!icon) return;
    const found = trashed();
    const id = await openIcon(icon, '');
    await say('trash');
    const isEmpty = !id || all('[data-itemkey]', frameOf(id)).length === 0;
    await say(found ? TRASH_LINES[found] : isEmpty ? 'trashEmpty' : 'trashFine');
    await close(id);
  };
  const lookForGames = async () => {
    const start = document.querySelector('[data-taskbar] > button');
    if (!start) return;
    await click(start);
    const programs = await until(() => menuItem((label) => label === i18n.t('common:startMenu.allPrograms')), 1500);
    if (programs) await moveTo(programs);
    const [game] = gameFiles();
    const entry = game && (await until(() => menuItem(isSuspect), 2000));
    if (entry) await moveTo(entry);
    if (!game) await wait(700);
    if (entry || !game) await say(game ? 'game' : 'noGame');
    await click(start);
    if (!game || entry) return;
    // Plus de menu, mais le reste est encore là.
    const icon = gameFiles().map(({ path }) => fileIcon(path)).find((candidate) => candidate !== undefined);
    if (icon) await moveTo(icon);
    const id = icon ? null : await opening(() => void openPath(getParentPath(game.path)!));
    await say('game');
    await close(id);
  };
  const readHistory = async () => {
    const seen = suspectVisit();
    const isEmpty = useWebStore.getState().visits.length === 0 || has('historyEmpty');
    const id = await openIcon(desktopIcon('internet-explorer'), 'http://www.toile2000.pc/');
    const button = id && all('button', frameOf(id)).find((candidate) => candidate.getAttribute('aria-label') === i18n.t('InternetExplorer:toolbar.history'));
    if (button) await click(button);
    const entry = seen && id && (await until(() => all('aside button', frameOf(id)).find(({ title }) => title === seen.url), 1500));
    if (entry) await moveTo(entry);
    await (seen ? say('history', { title: seen.title }) : say(isEmpty ? 'historyEmpty' : 'historyFine'));
    await close(id);
  };
  const readPapers = async () => {
    const id = await openDocuments();
    const codes = codesFile();
    if (codes) {
      const opened = await openFile(codes.path, id);
      await say('codes');
      await close(opened);
    }
    if (has('excuse')) await say('excuse');
    const card = bulletin('fake') ?? bulletin('real');
    if (!card) await say('noReport');
    else {
      const folder = id && itemIn(id, getParentPath(card.path)!);
      if (folder) {
        await doubleClick(folder.querySelector('img') ?? folder);
        await until(() => itemIn(id, card.path), 1500);
      }
      const opened = await openFile(card.path, id);
      await say(bulletin('fake') ? 'fake' : 'real');
      await close(opened);
    }
    await close(id);
  };
  const readEssay = async () => {
    const found = essays();
    await say('essay');
    if (found.length > 1) await say('essayMany', { count: found.length });
    const state = essayState(found[0]);
    const isElsewhere = found[0] && !fileIcon(found[0].path);
    const id = isElsewhere ? await openDocuments() : null;
    const opened = found[0] ? await openFile(found[0].path, id) : null;
    if (opened) await wait(900);
    await say(ESSAY_LINES[state]);
    await close(opened);
    await close(id);
  };

  const steps = [
    () => say('sit'),
    readMessages,
    clearScreen,
    async () => void (has('wallpaper') && (await say('wallpaper'))),
    readNote,
    openTrash,
    lookForGames,
    readHistory,
    readPapers,
    readEssay,
  ];
  for (const step of steps) {
    try {
      await step();
    } catch (error) {
      // Le temps de vérifier que ce n'est pas vous qui passez la scène.
      await wait(0);
      console.warn('Un geste a raté', error);
    }
  }
};

/** Le jeu lui-même, où qu'il soit rangé. */
export const gameProgram = (): string | undefined => gameFiles().find(({ path }) => extensionOf(path) === 'exe' && !/unins|setup|19s/i.test(path))?.path;
