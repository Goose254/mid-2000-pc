import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './wordpad.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { FontDialog } from '@/components/organisms/FontDialog/FontDialog';
import { SearchDialog } from '@/apps/Notepad/components/SearchDialog';
import { findNext, SearchOptions } from '@/apps/Notepad/textSearch';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import WordPadIcon from '@/assets/program-icons/wordpad.exe_14_128-6.png';
import { extensionOf, useFsStore } from '@/common/fs';
import { fsErrorMessage } from '@/common/fs/operations';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { systemDate } from '@/common/utils/systemClock';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { Select } from '@/components/atoms/Select/Select';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';
import { DocumentLaunchArgs, useFileDocument } from '@/components/organisms/FileDialog/useFileDocument';
import { readDocument, showDocument, textOf } from '../page';
import { fromText, toText } from '../richText';
import { isRtf, readRtf, writeRtf } from '../rtf';
import { useEditor } from '../useEditor';
import { COLORS } from '../colors';
import { FormatBar, ToolButton } from './FormatBar';
import { Ruler } from './Ruler';

const isPlainText = (path: string): boolean => extensionOf(path) === 'txt';

const readFile = (path: string | null) => {
  const content = path === null ? '' : useFsStore.getState().readFile(path);
  return isRtf(content) ? readRtf(content) : fromText(content);
};

const DATE_FORMATS: Intl.DateTimeFormatOptions[] = [
  { dateStyle: 'short' },
  { dateStyle: 'medium' },
  { dateStyle: 'long' },
  { dateStyle: 'full' },
  { timeStyle: 'short' },
  { timeStyle: 'medium' },
];

/** Fenêtre de WordPad. */
export const WordPadMainWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('WordPad');
  const { t: tCommon } = useTranslation();
  const pageRef = useRef<HTMLDivElement>(null);
  const editor = useEditor(pageRef);
  const { format, run } = editor;
  const [isModified, setIsModified] = useState(false);
  const [dialog, setDialog] = useState<'find' | 'replace' | 'date' | 'font' | 'about' | null>(null);
  const [search, setSearch] = useState<SearchOptions>({ query: '', matchCase: false, direction: 'down' });
  const [replacement, setReplacement] = useState('');
  const [dateFormat, setDateFormat] = useState(0);
  const [bars, setBars] = useState({ toolbar: true, formatBar: true, ruler: true, statusBar: true });
  const closeDialog = () => setDialog(null);

  const { name, newDocument, openDocument, save, saveAs, showMessage, dialogs } = useFileDocument({
    windowId,
    program: 'WordPad',
    untitled: t('untitled'),
    extension: 'rtf',
    filters: [
      { label: t('filter.rtf'), extensions: ['rtf', 'doc'] },
      { label: t('filter.text'), extensions: ['txt'] },
      { label: t('filter.all') },
    ],
    initialPath: args?.path ?? null,
    isModified,
    unsavedMessage: (name) => t('unsaved', { name }),
    load: (path) => {
      const paragraphs = readFile(path);
      if (pageRef.current) showDocument(pageRef.current, paragraphs);
      setIsModified(false);
      editor.focus();
    },
    write: (path) => {
      if (!pageRef.current) return;
      const paragraphs = readDocument(pageRef.current);
      useFsStore.getState().writeFile(path, isPlainText(path) ? toText(paragraphs) : writeRtf(paragraphs));
      setIsModified(false);
    },
  });

  const showMessageRef = useRef(showMessage);
  showMessageRef.current = showMessage;
  const initialPath = args?.path ?? null;
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    try {
      showDocument(page, readFile(initialPath));
    } catch (error) {
      showDocument(page, fromText(''));
      showMessageRef.current(`${initialPath}\n${fsErrorMessage(error)}`, 'error');
    }
    page.focus({ preventScroll: true });
  }, [initialPath]);

  const paste = async () => {
    try {
      run('insertText', await navigator.clipboard.readText());
    } catch {
      // Le navigateur refuse l'accès au presse-papiers hors de Ctrl+V.
      showMessage(t('pasteBlocked'));
    }
  };

  // --- Recherche -------------------------------------------------------------

  /** Texte de la page et bornes de la sélection dans ce texte. */
  const locate = () => {
    const page = pageRef.current;
    if (!page) return null;
    const content = textOf(page);
    const { range } = editor;
    const [start, end] = range ? content.offsetsOf(range) : [0, 0];
    return { ...content, start, end };
  };

  const goToNext = (options = search) => {
    if (options.query === '') {
      setDialog('find');
      return;
    }
    const content = locate();
    if (!content) return;
    // Contrairement au Bloc-notes, WordPad reprend à l'autre bout du document.
    const end = options.direction === 'down' ? 0 : content.text.length;
    let index = findNext(content.text, options, content.start, content.end);
    if (index === -1) index = findNext(content.text, options, end, end);
    if (index === -1) {
      showMessage(t('notFound'));
      return;
    }
    const focused = document.activeElement as HTMLElement | null;
    const range = content.rangeOf(index, index + options.query.length);
    pageRef.current?.focus({ preventScroll: true });
    editor.select(range);
    range.startContainer.parentElement?.scrollIntoView({ block: 'nearest' });
    if (focused?.closest('[role="dialog"]')) focused.focus();
  };

  const isMatch = (text: string) =>
    search.matchCase ? text === search.query : text.toLowerCase() === search.query.toLowerCase();

  const replaceNext = () => {
    const content = locate();
    if (content && content.start !== content.end && isMatch(content.text.slice(content.start, content.end))) {
      const focused = document.activeElement as HTMLElement | null;
      run('insertText', replacement);
      focused?.focus();
    }
    goToNext({ ...search, direction: 'down' });
  };

  const replaceEverything = () => {
    const focused = document.activeElement as HTMLElement | null;
    let from = 0;
    for (;;) {
      const content = locate();
      const index = content ? findNext(content.text, { ...search, direction: 'down' }, from, from) : -1;
      if (!content || index === -1) break;
      pageRef.current?.focus({ preventScroll: true });
      editor.select(content.rangeOf(index, index + search.query.length));
      run('insertText', replacement);
      from = index + replacement.length;
    }
    focused?.focus();
  };

  const openSearch = (kind: 'find' | 'replace') => {
    const selected = editor.range?.toString() ?? '';
    if (selected !== '' && !selected.includes('\n')) setSearch({ ...search, query: selected });
    setDialog(kind);
  };

  // --- Interface -------------------------------------------------------------

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest('[role="dialog"]')) return;
    const isControl = event.ctrlKey || event.metaKey;
    const shortcut = `${isControl ? 'ctrl+' : ''}${event.key.toLowerCase()}`;
    const action = {
      'ctrl+n': newDocument,
      'ctrl+o': openDocument,
      'ctrl+s': () => save(),
      'ctrl+f': () => openSearch('find'),
      'ctrl+h': () => openSearch('replace'),
      'ctrl+b': () => run('bold'),
      'ctrl+i': () => run('italic'),
      'ctrl+u': () => run('underline'),
      'ctrl+l': () => run('justifyLeft'),
      'ctrl+e': () => run('justifyCenter'),
      'ctrl+r': () => run('justifyRight'),
      f3: () => goToNext(),
      tab: () => run('insertText', '\t'),
    }[shortcut];
    if (!action) return;
    event.preventDefault();
    action();
  };

  const now = systemDate();
  const dates = DATE_FORMATS.map((options) => new Intl.DateTimeFormat(i18n.language, options).format(now));
  const barItem = (bar: keyof typeof bars) => (
    <MenuItem label={t(`menu.view.${bar}`)} mark={bars[bar] && 'check'} onClick={() => setBars({ ...bars, [bar]: !bars[bar] })} />
  );

  return (
    <div className={styles.wordpad} onKeyDown={handleKeyDown}>
      <WindowToolbar variant="plain">
        <WindowToolbarMenuButton label={t('menu.file.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.file.new')} info="Ctrl+N" onClick={newDocument} />
            <MenuItem label={t('menu.file.open')} info="Ctrl+O" onClick={openDocument} />
            <MenuItem label={t('menu.file.save')} info="Ctrl+S" onClick={() => save()} />
            <MenuItem label={t('menu.file.saveAs')} onClick={saveAs} />
            <MenuSeparator />
            <MenuItem label={t('menu.file.print')} info="Ctrl+P" disabled />
            <MenuItem label={t('menu.file.preview')} disabled />
            <MenuItem label={t('menu.file.pageSetup')} disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.file.send')} disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.file.exit')} onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.edit.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.edit.undo')} info="Ctrl+Z" onClick={() => run('undo')} />
            <MenuItem label={t('menu.edit.redo')} info="Ctrl+Y" onClick={() => run('redo')} />
            <MenuSeparator />
            <MenuItem label={t('menu.edit.cut')} info="Ctrl+X" disabled={!editor.hasSelection} onClick={() => run('cut')} />
            <MenuItem label={t('menu.edit.copy')} info="Ctrl+C" disabled={!editor.hasSelection} onClick={() => run('copy')} />
            <MenuItem label={t('menu.edit.paste')} info="Ctrl+V" onClick={() => void paste()} />
            <MenuItem label={t('menu.edit.clear')} info={t('menu.edit.clearKey')} disabled={!editor.hasSelection} onClick={() => run('delete')} />
            <MenuItem label={t('menu.edit.selectAll')} info="Ctrl+A" onClick={() => run('selectAll')} />
            <MenuSeparator />
            <MenuItem label={t('menu.edit.find')} info="Ctrl+F" onClick={() => openSearch('find')} />
            <MenuItem label={t('menu.edit.findNext')} info="F3" onClick={() => goToNext()} />
            <MenuItem label={t('menu.edit.replace')} info="Ctrl+H" onClick={() => openSearch('replace')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.view.label')}>
          <FloatingMenu>
            {barItem('toolbar')}
            {barItem('formatBar')}
            {barItem('ruler')}
            {barItem('statusBar')}
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.insert.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.insert.date')} onClick={() => setDialog('date')} />
            <MenuItem label={t('menu.insert.object')} disabled />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.format.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.format.font')} onClick={() => setDialog('font')} />
            <MenuItem label={t('menu.format.bullets')} mark={format.bullet && 'check'} onClick={() => run('insertUnorderedList')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={tCommon('helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.help.topics')} onClick={() => openHelp('wordpad')} />
            <MenuSeparator />
            <MenuItem label={t('menu.help.about')} onClick={() => setDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>

      {bars.toolbar && (
        <WindowToolbar className={styles.bar} role="toolbar" aria-label={t('menu.view.toolbar')}>
          <ToolButton name="new" label={t('tool.new')} onClick={newDocument} />
          <ToolButton name="open" label={t('tool.open')} onClick={openDocument} />
          <ToolButton name="save" label={t('tool.save')} onClick={() => save()} />
          <span className={styles.separator} />
          <ToolButton name="print" label={t('tool.print')} disabled onClick={() => undefined} />
          <ToolButton name="preview" label={t('tool.preview')} disabled onClick={() => undefined} />
          <span className={styles.separator} />
          <ToolButton name="find" label={t('tool.find')} onClick={() => openSearch('find')} />
          <span className={styles.separator} />
          <ToolButton name="cut" label={t('menu.edit.cut')} disabled={!editor.hasSelection} onClick={() => run('cut')} />
          <ToolButton name="copy" label={t('menu.edit.copy')} disabled={!editor.hasSelection} onClick={() => run('copy')} />
          <ToolButton name="paste" label={t('menu.edit.paste')} onClick={() => void paste()} />
          <ToolButton name="undo" label={t('menu.edit.undo')} onClick={() => run('undo')} />
          <span className={styles.separator} />
          <ToolButton name="date" label={t('tool.date')} onClick={() => setDialog('date')} />
          <span className={styles.end} />
        </WindowToolbar>
      )}
      {bars.formatBar && <FormatBar editor={editor} />}
      {bars.ruler && <Ruler />}

      <div className={styles.sheet}>
      <div
        ref={pageRef}
        className={styles.page}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={name}
        spellCheck={false}
        onInput={() => setIsModified(true)}
      />
      </div>

      {bars.statusBar && (
        <WindowStatusBar>
          <StatusBarItem>{t('status')}</StatusBarItem>
          <StatusBarItem className={styles.indicator} />
          <StatusBarItem className={styles.indicator} />
        </WindowStatusBar>
      )}

      {dialogs}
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
          onClose={() => {
            closeDialog();
            editor.focus();
          }}
        />
      )}
      {dialog === 'font' && (
        <FontDialog
          windowId={windowId}
          font={{ family: format.font, size: format.size, bold: format.bold, italic: format.italic }}
          effects={{
            isUnderlined: format.underline,
            color: format.color,
            colors: Object.entries(COLORS).map(([id, value]) => ({ label: t(`color.${id}`), value })),
          }}
          onSubmit={(font, effects) => {
            closeDialog();
            run('fontName', font.family);
            if (font.size !== format.size) editor.setSize(font.size);
            if (font.bold !== format.bold) run('bold');
            if (font.italic !== format.italic) run('italic');
            if (effects && effects.isUnderlined !== format.underline) run('underline');
            if (effects && effects.color !== format.color) run('foreColor', effects.color);
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === 'date' && (
        <FormDialog windowId={windowId} title={t('date.title')} onSubmit={() => run('insertText', dates[dateFormat])} onClose={closeDialog}>
          <label className={styles.dates}>
            {t('date.formats')}
            <Select size={dates.length} value={dateFormat} onChange={(event) => setDateFormat(Number(event.target.value))}>
              {dates.map((date, index) => (
                <option key={index} value={index}>
                  {date}
                </option>
              ))}
            </Select>
          </label>
        </FormDialog>
      )}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.help.about')} program={tCommon('apps.wordPad')} icon={WordPadIcon} onClose={closeDialog} />
      )}
    </div>
  );
};
