import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './notepad.module.scss';

import { getBaseName, getParentPath, useFsStore } from '@/common/fs';
import { systemDate } from '@/common/utils/systemClock';
import { fsErrorMessage } from '@/common/fs/operations';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog, FileFilter } from '@/components/organisms/FileDialog/FileDialog';
import { DEFAULT_FONT, fontStyle, NotepadFont } from '../font';
import { caretPosition, findNext, lineStart, replaceAll, SearchOptions } from '../textSearch';
import { FontDialog } from './FontDialog';
import { GoToDialog } from './GoToDialog';
import { SearchDialog } from './SearchDialog';
import NotepadIcon from '@/assets/windows-icons/file-text-32.png';

interface NotepadProps {
  windowId: string;
  /** Fichier à ouvrir, ou `null` pour un document vierge. */
  initialPath: string | null;
}

interface NotepadSettings {
  wrap: boolean;
  showStatusBar: boolean;
  font: NotepadFont;
}

/** Boîte ouverte ; `then` est la suite d'une action en attente d'enregistrement. */
type OpenDialog =
  | { kind: 'open' | 'find' | 'replace' | 'goTo' | 'font' | 'about' }
  | { kind: 'saveAs'; then?: () => void }
  | { kind: 'unsaved'; then: () => void };

const SETTINGS_KEY = 'mid-2000-pc-notepad-v1';

const loadSettings = (): NotepadSettings => ({
  wrap: false,
  showStatusBar: false,
  font: DEFAULT_FONT,
  ...(readStored(SETTINGS_KEY) as Partial<NotepadSettings> | null),
});

/** Le disque garde les fins de ligne de Windows ; la zone de texte n'a que `\n`. */
const readText = (path: string): string => useFsStore.getState().readFile(path).replace(/\r\n/g, '\n');

const readInitialText = (path: string | null): string => {
  try {
    return path === null ? '' : readText(path);
  } catch {
    return '';
  }
};

/** Fenêtre du Bloc-notes, fidèle à Windows XP. */
export const NotepadMainWindow: React.FC<NotepadProps> = ({ windowId, initialPath }) => {
  const { t, i18n } = useTranslation('Notepad');
  const { t: tCommon } = useTranslation();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const [path, setPath] = useState(initialPath);
  const [savedText, setSavedText] = useState(() => readInitialText(initialPath));
  const [text, setText] = useState(savedText);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [settings, setSettings] = useState(loadSettings);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<{ text: string; icon: 'error' | 'info' } | null>(null);
  const [search, setSearch] = useState<SearchOptions>({ query: '', matchCase: false, direction: 'down' });
  const [replacement, setReplacement] = useState('');

  const name = path === null ? t('untitled') : getBaseName(path);
  const isModified = text !== savedText;
  const hasSelection = selection.start !== selection.end;
  const caret = caretPosition(text, selection.start);
  const filters: FileFilter[] = [
    { label: t('filter.text'), extensions: ['txt'] },
    { label: t('filter.all') },
  ];

  const updateSettings = (change: Partial<NotepadSettings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    writeStored(SETTINGS_KEY, next);
  };

  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: `${name} - ${tCommon('apps.notepad')}` });
  }, [windowId, name, tCommon]);

  // On écrit dès l'ouverture, sans avoir à cliquer dans la page.
  useEffect(() => textRef.current?.focus({ preventScroll: true }), []);

  // Fermer la fenêtre ou la session demande d'abord ce qu'on fait du texte.
  useEffect(() => {
    const beforeClose = (proceed: () => void) => {
      if (!isModified) return true;
      setDialog({ kind: 'unsaved', then: proceed });
      return false;
    };
    useWindowsStore.getState().updateWindow(windowId, { beforeClose });
  }, [windowId, isModified]);

  // De même en fermant l'onglet du navigateur.
  useEffect(() => {
    if (!isModified) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isModified]);

  // --- Fichier ---------------------------------------------------------------

  const closeDialog = () => setDialog(null);

  const showText = (nextPath: string | null, nextText: string) => {
    setPath(nextPath);
    setSavedText(nextText);
    setText(nextText);
    setSelection({ start: 0, end: 0 });
    textRef.current?.focus();
  };

  /** Exécute `action`, après avoir proposé d'enregistrer le texte modifié. */
  const afterSaving = (action: () => void) => {
    if (isModified) setDialog({ kind: 'unsaved', then: action });
    else action();
  };

  const saveTo = (target: string, then?: () => void) => {
    try {
      useFsStore.getState().writeFile(target, text.replace(/\n/g, '\r\n'));
    } catch (error) {
      setMessage({ text: `${target}\n${fsErrorMessage(error)}`, icon: 'error' });
      return;
    }
    setPath(target);
    setSavedText(text);
    then?.();
  };

  const save = (then?: () => void) => {
    if (path === null) setDialog({ kind: 'saveAs', then });
    else saveTo(path, then);
  };

  const openFile = (target: string) => {
    closeDialog();
    try {
      showText(target, readText(target));
    } catch (error) {
      setMessage({ text: `${target}\n${fsErrorMessage(error)}`, icon: 'error' });
    }
  };

  const newDocument = () => afterSaving(() => showText(null, ''));
  const openDocument = () => afterSaving(() => setDialog({ kind: 'open' }));

  // --- Edition ---------------------------------------------------------------

  /** Commande du navigateur : contrairement à `setText`, elle peut être annulée. */
  const edit = (command: 'undo' | 'cut' | 'copy' | 'delete' | 'insertText', value?: string) => {
    textRef.current?.focus();
    document.execCommand(command, false, value);
  };

  const paste = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      edit('insertText', clipboardText.replace(/\r\n/g, '\n'));
    } catch {
      // Le navigateur refuse l'accès au presse-papiers hors de Ctrl+V.
      setMessage({ text: t('pasteBlocked'), icon: 'info' });
    }
  };

  const selectRange = (start: number, end: number) => {
    const area = textRef.current;
    if (!area) return;
    const focused = document.activeElement as HTMLElement | null;
    area.setSelectionRange(start, end);
    // Le navigateur ne fait défiler jusqu'à la sélection qu'en prenant le focus.
    area.blur();
    area.focus();
    const lineHeight = area.scrollHeight / Math.max(1, text.split('\n').length);
    const top = (caretPosition(text, start).line - 1) * lineHeight;
    if (top < area.scrollTop || top > area.scrollTop + area.clientHeight - lineHeight) {
      area.scrollTop = top - area.clientHeight / 2;
    }
    if (focused?.closest('[role="dialog"]')) focused.focus();
  };

  const goToNext = (options = search) => {
    const area = textRef.current;
    if (!area) return;
    if (options.query === '') {
      setDialog({ kind: 'find' });
      return;
    }
    const index = findNext(text, options, area.selectionStart, area.selectionEnd);
    if (index === -1) setMessage({ text: t('search.notFound', { query: options.query }), icon: 'info' });
    else selectRange(index, index + options.query.length);
  };

  const replaceNext = () => {
    const area = textRef.current;
    if (!area) return;
    const selected = text.slice(area.selectionStart, area.selectionEnd);
    const isMatch = search.matchCase
      ? selected === search.query
      : selected.toLowerCase() === search.query.toLowerCase();
    if (!isMatch) {
      goToNext({ ...search, direction: 'down' });
      return;
    }
    const focused = document.activeElement as HTMLElement | null;
    edit('insertText', replacement);
    focused?.focus();
    const index = findNext(area.value, { ...search, direction: 'down' }, area.selectionStart, area.selectionEnd);
    if (index !== -1) area.setSelectionRange(index, index + search.query.length);
  };

  const replaceEverything = () => {
    const area = textRef.current;
    const next = replaceAll(text, search.query, replacement, search.matchCase);
    if (!area || next === text) return;
    const focused = document.activeElement as HTMLElement | null;
    area.select();
    edit('insertText', next);
    focused?.focus();
  };

  const insertDateTime = () =>
    edit(
      'insertText',
      new Intl.DateTimeFormat(i18n.language, { timeStyle: 'short' }).format(systemDate()) +
        ' ' +
        new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(systemDate())
    );

  const openSearch = (kind: 'find' | 'replace') => {
    const selected = text.slice(selection.start, selection.end);
    if (selected !== '' && !selected.includes('\n')) setSearch({ ...search, query: selected });
    setDialog({ kind });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const isControl = event.ctrlKey || event.metaKey;
    const shortcut = `${isControl ? 'ctrl+' : ''}${event.key.toLowerCase()}`;
    const action = {
      'ctrl+n': newDocument,
      'ctrl+o': openDocument,
      'ctrl+s': () => save(),
      'ctrl+f': () => openSearch('find'),
      'ctrl+h': () => openSearch('replace'),
      'ctrl+g': () => !settings.wrap && setDialog({ kind: 'goTo' }),
      f3: () => goToNext(),
      f5: insertDateTime,
    }[shortcut];
    if (!action) return;
    event.preventDefault();
    action();
  };

  return (
    <div className={styles.notepad} onKeyDown={handleKeyDown}>
      <WindowToolbar variant="plain" lastToolbar>
        <WindowToolbarMenuButton label={t('menu.file.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.file.new')} info="Ctrl+N" onClick={newDocument} />
            <MenuItem label={t('menu.file.open')} info="Ctrl+O" onClick={openDocument} />
            <MenuItem label={t('menu.file.save')} info="Ctrl+S" onClick={() => save()} />
            <MenuItem label={t('menu.file.saveAs')} onClick={() => setDialog({ kind: 'saveAs' })} />
            <MenuSeparator />
            <MenuItem label={t('menu.file.pageSetup')} disabled />
            <MenuItem label={t('menu.file.print')} info="Ctrl+P" disabled />
            <MenuSeparator />
            <MenuItem
              label={t('menu.file.exit')}
              onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)}
            />
          </FloatingMenu>
        </WindowToolbarMenuButton>

        <WindowToolbarMenuButton label={t('menu.edit.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.edit.undo')} info="Ctrl+Z" disabled={!isModified} onClick={() => edit('undo')} />
            <MenuSeparator />
            <MenuItem label={t('menu.edit.cut')} info="Ctrl+X" disabled={!hasSelection} onClick={() => edit('cut')} />
            <MenuItem label={t('menu.edit.copy')} info="Ctrl+C" disabled={!hasSelection} onClick={() => edit('copy')} />
            <MenuItem label={t('menu.edit.paste')} info="Ctrl+V" onClick={() => void paste()} />
            <MenuItem
              label={t('menu.edit.delete')}
              info={t('menu.edit.deleteKey')}
              disabled={!hasSelection}
              onClick={() => edit('delete')}
            />
            <MenuSeparator />
            <MenuItem
              label={t('menu.edit.find')}
              info="Ctrl+F"
              disabled={text === ''}
              onClick={() => openSearch('find')}
            />
            <MenuItem label={t('menu.edit.findNext')} info="F3" disabled={text === ''} onClick={() => goToNext()} />
            <MenuItem label={t('menu.edit.replace')} info="Ctrl+H" onClick={() => openSearch('replace')} />
            <MenuItem
              label={t('menu.edit.goTo')}
              info="Ctrl+G"
              disabled={settings.wrap}
              onClick={() => setDialog({ kind: 'goTo' })}
            />
            <MenuSeparator />
            <MenuItem
              label={t('menu.edit.selectAll')}
              info="Ctrl+A"
              onClick={() => {
                textRef.current?.focus();
                textRef.current?.select();
              }}
            />
            <MenuItem label={t('menu.edit.timeDate')} info="F5" onClick={insertDateTime} />
          </FloatingMenu>
        </WindowToolbarMenuButton>

        <WindowToolbarMenuButton label={t('menu.format.label')}>
          <FloatingMenu>
            <MenuItem
              label={t('menu.format.wordWrap')}
              mark={settings.wrap && 'check'}
              onClick={() => updateSettings({ wrap: !settings.wrap })}
            />
            <MenuItem label={t('menu.format.font')} onClick={() => setDialog({ kind: 'font' })} />
          </FloatingMenu>
        </WindowToolbarMenuButton>

        <WindowToolbarMenuButton label={t('menu.view.label')}>
          <FloatingMenu>
            <MenuItem
              label={t('menu.view.statusBar')}
              mark={settings.showStatusBar && !settings.wrap && 'check'}
              disabled={settings.wrap}
              onClick={() => updateSettings({ showStatusBar: !settings.showStatusBar })}
            />
          </FloatingMenu>
        </WindowToolbarMenuButton>

        <WindowToolbarMenuButton label="?">
          <FloatingMenu>
            <MenuItem label={t('menu.help.topics')} disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.help.about')} onClick={() => setDialog({ kind: 'about' })} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>

      <textarea
        ref={textRef}
        className={`${styles.textArea} ${settings.wrap ? styles.wrap : ''}`}
        style={fontStyle(settings.font)}
        aria-label={name}
        value={text}
        spellCheck={false}
        wrap={settings.wrap ? 'soft' : 'off'}
        onChange={(event) => setText(event.target.value)}
        onSelect={(event) =>
          setSelection({ start: event.currentTarget.selectionStart, end: event.currentTarget.selectionEnd })
        }
      />

      {settings.showStatusBar && !settings.wrap && (
        <div className={styles.statusBar}>
          <div className={styles.statusPanel}>{t('position', caret)}</div>
        </div>
      )}

      {(dialog?.kind === 'open' || dialog?.kind === 'saveAs') && (
        <FileDialog
          windowId={windowId}
          mode={dialog.kind === 'open' ? 'open' : 'save'}
          initialName={dialog.kind === 'open' ? '' : path === null ? `${name}.txt` : name}
          initialDirectory={(path && getParentPath(path)) ?? undefined}
          filters={filters}
          onSelect={(target) => {
            closeDialog();
            if (dialog.kind === 'saveAs') saveTo(target, dialog.then);
            else openFile(target);
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'unsaved' && (
        <MessageBox
          windowId={windowId}
          title={tCommon('apps.notepad')}
          icon="warning"
          message={t('unsaved', { name })}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => {
            closeDialog();
            save(dialog.then);
          }}
          denyLabel={tCommon('dialog.no')}
          onDeny={() => {
            closeDialog();
            dialog.then();
          }}
          cancelLabel={tCommon('dialog.cancel')}
          onCancel={closeDialog}
        />
      )}
      {(dialog?.kind === 'find' || dialog?.kind === 'replace') && (
        <SearchDialog
          windowId={windowId}
          mode={dialog.kind}
          options={search}
          replacement={replacement}
          onChange={setSearch}
          onReplacementChange={setReplacement}
          onFindNext={() => goToNext(dialog.kind === 'replace' ? { ...search, direction: 'down' } : search)}
          onReplace={replaceNext}
          onReplaceAll={replaceEverything}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'goTo' && (
        <GoToDialog
          windowId={windowId}
          currentLine={caret.line}
          onSubmit={(line) => {
            const start = lineStart(text, line);
            if (start === null) {
              setMessage({ text: t('goTo.outOfRange'), icon: 'info' });
              return;
            }
            closeDialog();
            selectRange(start, start);
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'font' && (
        <FontDialog
          windowId={windowId}
          font={settings.font}
          onSubmit={(font) => {
            updateSettings({ font });
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'about' && (
        <AboutDialog
          windowId={windowId}
          title={t('menu.help.about')}
          program={tCommon('apps.notepad')}
          icon={NotepadIcon}
          onClose={closeDialog}
        />
      )}
      {message && (
        <MessageBox
          windowId={windowId}
          title={tCommon('apps.notepad')}
          icon={message.icon}
          message={message.text}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => setMessage(null)}
        />
      )}
    </div>
  );
};
