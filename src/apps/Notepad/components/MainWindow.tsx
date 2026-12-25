import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './notepad.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { shownText, useFsStore } from '@/common/fs';
import { systemDate } from '@/common/utils/systemClock';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { escapeHtml } from '@/common/utils/escapeHtml';
import { readStored, writeStored } from '@/common/utils/storage';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { useFileDocument } from '@/components/organisms/FileDialog/useFileDocument';
import { usePrinting } from '@/components/organisms/Printing/usePrinting';
import { DEFAULT_FONT, fontStyle, NotepadFont } from '../font';
import { caretPosition, findNext, lineStart, replaceAll, SearchOptions } from '../textSearch';
import { FontDialog } from '@/components/organisms/FontDialog/FontDialog';
import { GoToDialog } from './GoToDialog';
import { SearchDialog } from './SearchDialog';
import NotepadIcon from '@/assets/icons/notepad.svg';

interface NotepadProps {
  windowId: string;
  /** Fichier à ouvrir, ou `null` pour un document vierge. */
  initialPath: string | null;
  /** Texte pas encore enregistré, d'une session reprise. */
  draft?: string;
}

interface NotepadSettings {
  wrap: boolean;
  showStatusBar: boolean;
  font: NotepadFont;
}

type OpenDialog = 'find' | 'replace' | 'goTo' | 'font' | 'about';

const SETTINGS_KEY = 'mid-2000-pc-notepad-v1';

const loadSettings = (): NotepadSettings => ({
  wrap: false,
  showStatusBar: false,
  font: DEFAULT_FONT,
  ...(readStored(SETTINGS_KEY) as Partial<NotepadSettings> | null),
});

/** Le disque garde les fins de ligne de Windows ; la zone de texte n'a que `\n`. */
const readText = (path: string): string => shownText(useFsStore.getState().readFile(path)).replace(/\r\n/g, '\n');

const readInitialText = (path: string | null): string => {
  try {
    return path === null ? '' : readText(path);
  } catch {
    return '';
  }
};

/** Fenêtre du Bloc-notes, fidèle à Windows XP. */
export const NotepadMainWindow: React.FC<NotepadProps> = ({ windowId, initialPath, draft }) => {
  const { t, i18n } = useTranslation('Notepad');
  const { t: tCommon } = useTranslation();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const [savedText, setSavedText] = useState(() => readInitialText(initialPath));
  const [text, setText] = useState(draft ?? savedText);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [settings, setSettings] = useState(loadSettings);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [search, setSearch] = useState<SearchOptions>({ query: '', matchCase: false, direction: 'down' });
  const [replacement, setReplacement] = useState('');

  const isModified = text !== savedText;
  const hasSelection = selection.start !== selection.end;
  const caret = caretPosition(text, selection.start);
  const closeDialog = () => setDialog(null);

  const { name, newDocument, openDocument, save, saveAs, showMessage, dialogs } = useFileDocument({
    windowId,
    program: tCommon('apps.notepad'),
    untitled: t('untitled'),
    extension: 'txt',
    filters: [{ label: t('filter.text'), extensions: ['txt'] }, { label: t('filter.all') }],
    hasEncoding: true,
    initialPath,
    isModified,
    unsavedMessage: (name) => t('unsaved', { name }),
    load: (path) => {
      const next = path === null ? '' : readText(path);
      if (path?.toLowerCase().endsWith('.rtf')) tried('blocnotes-dessous-du-rtf');
      setSavedText(next);
      setText(next);
      setSelection({ start: 0, end: 0 });
      textRef.current?.focus();
    },
    write: (path) => {
      useFsStore.getState().writeFile(path, text.replace(/\n/g, '\r\n'));
      setSavedText(text);
    },
    getDraft: () => text,
  });

  const printing = usePrinting({
    windowId,
    name,
    hasHeader: true,
    getHtml: () => {
      const { family, size, bold, italic } = settings.font;
      // Des apostrophes : la règle est écrite dans un attribut.
      return `<div style="white-space:pre-wrap;line-height:1.2;font:${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${size}pt '${family}'">${escapeHtml(text)}</div>`;
    },
  });

  const updateSettings = (change: Partial<NotepadSettings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    writeStored(SETTINGS_KEY, next);
  };

  // On écrit dès l'ouverture, sans avoir à cliquer dans la page.
  useEffect(() => textRef.current?.focus({ preventScroll: true }), []);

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
      showMessage(t('pasteBlocked'));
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
      setDialog('find');
      return;
    }
    const index = findNext(text, options, area.selectionStart, area.selectionEnd);
    if (index === -1) showMessage(t('search.notFound', { query: options.query }));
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

  const insertDateTime = () => {
    edit(
      'insertText',
      new Intl.DateTimeFormat(i18n.language, { timeStyle: 'short' }).format(systemDate()) +
        ' ' +
        new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(systemDate())
    );
    tried('blocnotes-heure-f5');
  };

  const openSearch = (kind: 'find' | 'replace') => {
    const selected = text.slice(selection.start, selection.end);
    if (selected !== '' && !selected.includes('\n')) setSearch({ ...search, query: selected });
    setDialog(kind);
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
      'ctrl+g': () => !settings.wrap && setDialog('goTo'),
      'ctrl+p': printing.print,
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
            <MenuItem label={t('menu.file.saveAs')} onClick={saveAs} />
            <MenuSeparator />
            <MenuItem label={t('menu.file.pageSetup')} onClick={printing.setup} />
            <MenuItem label={t('menu.file.print')} info="Ctrl+P" onClick={printing.print} />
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
              onClick={() => setDialog('goTo')}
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
            <MenuItem label={t('menu.format.font')} onClick={() => setDialog('font')} />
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

        <WindowToolbarMenuButton label={tCommon('helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.help.topics')} onClick={() => openHelp('notepad')} />
            <MenuSeparator />
            <MenuItem label={t('menu.help.about')} onClick={() => setDialog('about')} />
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
        <WindowStatusBar>
          <StatusBarItem />
          <StatusBarItem className={styles.position}>{t('position', caret)}</StatusBarItem>
        </WindowStatusBar>
      )}

      {dialogs}
      {printing.dialogs}
      {(dialog === 'find' || dialog === 'replace') && (
        <SearchDialog
          windowId={windowId}
          mode={dialog}
          options={search}
          replacement={replacement}
          onChange={setSearch}
          onReplacementChange={setReplacement}
          onFindNext={() => goToNext(dialog === 'replace' ? { ...search, direction: 'down' } : search)}
          onReplace={replaceNext}
          onReplaceAll={replaceEverything}
          onClose={closeDialog}
        />
      )}
      {dialog === 'goTo' && (
        <GoToDialog
          windowId={windowId}
          currentLine={caret.line}
          onSubmit={(line) => {
            const start = lineStart(text, line);
            if (start === null) {
              showMessage(t('goTo.outOfRange'));
              return;
            }
            closeDialog();
            selectRange(start, start);
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === 'font' && (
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
      {dialog === 'about' && (
        <AboutDialog
          windowId={windowId}
          title={t('menu.help.about')}
          program={tCommon('apps.notepad')}
          icon={NotepadIcon}
          onClose={closeDialog}
        />
      )}
    </div>
  );
};
