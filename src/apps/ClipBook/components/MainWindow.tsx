import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './clipbook.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFsStore } from '@/common/fs';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { useWindowKeys } from '@/common/utils/useWindowKeys';
import AlbumIcon from '@/assets/clipbook/album-small.png';
import ClipboardIcon from '@/assets/clipbook/clipboard-small.png';
import ClipBookIcon from '@/assets/clipbook/clipbook.png';
import ToolStrip from '@/assets/clipbook/toolbar.png';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import { WindowControlIcon } from '@/components/atoms/WindowControlIcon/WindowControlIcon';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { MenuBar, type MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { findPage, formatClip, parseClip, pasteInto, type Content } from '../album';
import { peekClipboard, putInClipboard, receivePaste, requestContent, useClipboardStore } from '../clipboard';
import { cascade, tile, type Area, type Rect } from '../mdi';
import { useAlbumStore, type View } from '../settings';
import { AlbumView } from './AlbumView';
import { ChildWindow, type Child } from './ChildWindow';
import { ConnectDialog, PasteDialog, ShareDialog } from './ClipBookDialogs';
import { ContentView } from './ContentView';

type ChildId = Child['id'];
/** Présentations du Presse-papiers, selon ce qu'il contient. */
const FORMATS = { text: ['text', 'oem', 'unicode'], image: ['bitmap', 'dib'], files: ['files'] } as const;
type Format = 'default' | (typeof FORMATS)[Content['kind']][number];

const VIEWS: View[] = ['contents', 'thumbnails', 'page'];
/** Places dans la barre d'outils de `clipbrd.exe`. */
const TOOLS = { connect: 0, disconnect: 1, share: 2, unshare: 3, copy: 5, paste: 6, remove: 7, contents: 8, thumbnails: 9, page: 10 };

type Open =
  | { kind: 'paste' | 'connect' | 'share' | 'open' | 'save' | 'about' | 'clear' | 'removePage' }
  | { kind: 'replace'; name: string; isShared: boolean }
  | { kind: 'load'; path: string }
  | { kind: 'message'; text: string };

/** Fenêtre du Gestionnaire de l'Album, avec l'Album local et le Presse-papiers dedans. */
export const ClipBookMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('ClipBook');
  const { settings, change } = useAlbumStore();
  const { pages, view } = settings;
  const content = useClipboardStore((state) => state.content);
  const isWindowActive = useWindowsStore((state) => state.windows.some(({ id, isActive }) => id === windowId && isActive));
  const areaRef = useRef<HTMLDivElement>(null);
  const [children, setChildren] = useState<Child[]>([]);
  /** De la plus basse à la plus haute ; la dernière est active. */
  const [order, setOrder] = useState<ChildId[]>(['clipboard', 'album']);
  const [isMaximized, setIsMaximized] = useState(false);
  const [selected, setSelected] = useState<string | null>(pages[0]?.name ?? null);
  const [format, setFormat] = useState<Format>('default');
  const [open, setOpen] = useState<Open | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const active = order[order.length - 1];
  const isAlbum = active === 'album';
  const page = pages.find(({ name }) => name === selected);
  const title = (id: ChildId) => t(id);
  const activeChild = children.find(({ id }) => id === active);
  const showsMaximized = isMaximized && activeChild !== undefined && !activeChild.isMinimized;

  const area = useCallback((): Area => ({ width: areaRef.current?.clientWidth ?? 0, height: areaRef.current?.clientHeight ?? 0 }), []);
  const activate = (id: ChildId) => setOrder((list) => (list[list.length - 1] === id ? list : [...list.filter((other) => other !== id), id]));
  const updateChild = (id: ChildId, changes: Partial<Child>) => setChildren((list) => list.map((child) => (child.id === id ? { ...child, ...changes } : child)));

  // Les fenêtres internes s'ouvrent côte à côte : la place n'est connue qu'une fois affichée.
  useLayoutEffect(() => {
    const [album, clipboard] = tile(2, area(), 'vertical');
    setChildren([
      { id: 'album', rect: album, isMinimized: false },
      { id: 'clipboard', rect: clipboard, isMinimized: false },
    ]);
  }, [area]);

  // Agrandie, une fenêtre interne ajoute son nom au titre.
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, { title: showsMaximized ? `${t('title')} - [${t(active)}]` : t('title') });
  }, [windowId, showsMaximized, active, t]);

  // Au retour dans l'Album, le Presse-papiers a pu changer.
  useEffect(() => {
    if (isWindowActive) void peekClipboard();
  }, [isWindowActive]);
  useEffect(() => setFormat('default'), [content]);

  const dismiss = () => setOpen(null);
  const say = (text: string) => setOpen({ kind: 'message', text });

  const arrange = (rects: Rect[]) => {
    setIsMaximized(false);
    // L'active passe en premier, comme la mosaïque de Windows.
    const ids = [...order].reverse();
    const visible = ids.filter((id) => !children.find((child) => child.id === id)?.isMinimized);
    setChildren((list) => list.map((child) => (visible.includes(child.id) ? { ...child, rect: rects[visible.indexOf(child.id)] } : child)));
  };
  const count = children.filter(({ isMinimized }) => !isMinimized).length;
  const cascadeAll = () => arrange(cascade(count, area()).reverse());
  const tileAll = (direction: 'horizontal' | 'vertical') => arrange(tile(count, area(), direction));

  /** Colle dans une page ; `false` si l'Album est plein. */
  const store = (name: string, pasted: Content): boolean => {
    const next = pasteInto(pages, name, pasted);
    if (!next) {
      say(t('full'));
      return false;
    }
    change({ pages: next });
    tried('album-garder-une-page');
    setSelected(findPage(next, name)?.name ?? null);
    activate('album');
    return true;
  };
  const paste = (name: string, isShared: boolean) => {
    if (content && store(name, content)) setOpen(isShared ? { kind: 'share' } : null);
  };
  const askPaste = async () => {
    if (await requestContent()) setOpen({ kind: 'paste' });
  };
  const pasteInPage = async () => {
    const pasted = await requestContent();
    if (pasted && page) store(page.name, pasted);
  };
  const copy = () => page && putInClipboard(page.content);
  const setShared = (isShared: boolean) => change({ pages: pages.map((other) => (other.name === selected ? { ...other, isShared } : other)) });
  const removePage = () => {
    const index = pages.findIndex(({ name }) => name === selected);
    change({ pages: pages.filter(({ name }) => name !== selected) });
    setSelected((pages[index + 1] ?? pages[index - 1])?.name ?? null);
    dismiss();
  };

  const load = (path: string) => {
    const fs = useFsStore.getState();
    try {
      putInClipboard(parseClip(fs.readFile(path), fs.readImage(path)));
      activate('clipboard');
      dismiss();
    } catch {
      say(t('failed'));
    }
  };
  const save = (path: string) => {
    if (!content) return;
    const { text, image } = formatClip(content);
    try {
      useFsStore.getState().writeFile(path, text, image);
      dismiss();
    } catch {
      say(t('failed'));
    }
  };

  const canCopy = isAlbum && page !== undefined;
  const canRemove = isAlbum ? page !== undefined : content !== null;
  const remove = () => canRemove && setOpen({ kind: isAlbum ? 'removePage' : 'clear' });

  useWindowKeys(windowId, { 'Ctrl+C': () => canCopy && copy(), 'Ctrl+G': () => canCopy && void pasteInPage(), Delete: remove, F5: () => void peekClipboard() }, open === null);

  // Ctrl+V : l'événement apporte le contenu sans qu'il faille d'autorisation.
  const accepts = isWindowActive && open === null;
  useEffect(() => {
    if (!accepts) return;
    const handlePaste = (event: ClipboardEvent) => {
      event.preventDefault();
      void receivePaste(event).then((pasted) => pasted && setOpen({ kind: 'paste' }));
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [accepts]);

  const viewItems: (MenuEntry | null)[] = isAlbum
    ? VIEWS.map((name) => ({ label: t(`menu.${name}`), mark: view === name && 'bullet', disabled: name === 'page' && !page, onClick: () => change({ view: name }) }))
    : [
        { label: t('format.default'), mark: format === 'default' && 'bullet', onClick: () => setFormat('default') },
        ...(content ? FORMATS[content.kind].map((name) => ({ label: t(`format.${name}`), mark: format === name && ('bullet' as const), onClick: () => setFormat(name) })) : []),
      ];

  const menus = [
    {
      label: t('menu.file'),
      items: [
        { label: t('menu.open'), onClick: () => setOpen({ kind: 'open' }) },
        { label: t('menu.saveAs'), disabled: !content, onClick: () => setOpen({ kind: 'save' }) },
        null,
        { label: t('menu.share'), disabled: !canCopy || page.isShared, onClick: () => setOpen({ kind: 'share' }) },
        { label: t('menu.unshare'), disabled: !canCopy || !page.isShared, onClick: () => setShared(false) },
        null,
        { label: t('menu.connect'), onClick: () => setOpen({ kind: 'connect' }) },
        { label: t('menu.disconnect'), disabled: true },
        null,
        { label: t('menu.quit'), onClick: () => useWindowsStore.getState().requestCloseWindow(windowId) },
      ],
    },
    {
      label: t('menu.edit'),
      items: [
        { label: t('menu.copy'), info: 'Ctrl+C', disabled: !canCopy, onClick: copy },
        { label: t('menu.paste'), info: 'Ctrl+V', onClick: () => void askPaste() },
        { label: t('menu.pasteInPage'), info: 'Ctrl+G', disabled: !canCopy, onClick: () => void pasteInPage() },
        { label: t('menu.remove'), info: t('menu.deleteKey'), disabled: !canRemove, onClick: remove },
      ],
    },
    // Les droits supposent un domaine et le service DDE réseau.
    { label: t('menu.security'), items: ['permissions', 'audit', 'owner'].map((name) => ({ label: t(`menu.${name}`), disabled: true })) },
    {
      label: t('menu.view'),
      items: [
        { label: t('menu.toolbar'), mark: settings.showsToolbar && ('check' as const), onClick: () => change({ showsToolbar: !settings.showsToolbar }) },
        { label: t('menu.statusBar'), mark: settings.showsStatusBar && ('check' as const), onClick: () => change({ showsStatusBar: !settings.showsStatusBar }) },
        null,
        ...viewItems,
      ],
    },
    {
      label: t('menu.window'),
      items: [
        { label: t('menu.cascade'), info: t('menu.cascadeKey'), onClick: cascadeAll },
        { label: t('menu.tileHorizontal'), onClick: () => tileAll('horizontal') },
        { label: t('menu.tileVertical'), info: t('menu.tileKey'), onClick: () => tileAll('vertical') },
        // Réduites, les fenêtres internes sont toujours rangées en bas.
        { label: t('menu.arrangeIcons') },
        { label: t('menu.refresh'), info: 'F5', onClick: () => void peekClipboard() },
        null,
        ...(['album', 'clipboard'] as const).map((id, index) => ({
          label: `${index + 1} ${title(id)}`,
          mark: active === id && ('check' as const),
          onClick: () => {
            updateChild(id, { isMinimized: false });
            activate(id);
          },
        })),
      ],
    },
    { label: '?', items: [{ label: t('menu.help'), onClick: () => openHelp() }, null, { label: t('menu.about'), onClick: () => setOpen({ kind: 'about' }) }] },
  ];

  const tool = (name: keyof typeof TOOLS, isEnabled: boolean, onClick: () => void, isPressed?: boolean) => (
    <button type="button" className={styles.tool} title={t(`tip.${name}`)} aria-label={t(`tip.${name}`)} aria-pressed={isPressed} disabled={!isEnabled} onClick={onClick}>
      <StripIcon strip={ToolStrip} index={TOOLS[name]} height={15} />
    </button>
  );

  const pageNumber = pages.findIndex(({ name }) => name === selected) + 1;
  const pageStatus = view === 'page' && pageNumber > 0 ? t('pageOf', { page: pageNumber, count: pages.length }) : t(pages.length === 1 ? 'onePage' : 'pages', { count: pages.length });
  const views: Record<ChildId, React.ReactNode> = {
    album: <AlbumView pages={pages} view={view} selected={selected} onSelect={setSelected} onOpen={() => change({ view: 'page' })} />,
    clipboard: (
      <div className={styles.content} tabIndex={0} aria-label={t('clipboard')}>
        {content && <ContentView content={content} isOem={format === 'oem'} label={t('clipboard')} />}
      </div>
    ),
  };

  return (
    <div
      className={styles.clipbook}
      onKeyDown={(event) => {
        if (!event.shiftKey || open) return;
        if (event.key === 'F5') cascadeAll();
        else if (event.key === 'F4') tileAll('vertical');
        else return;
        event.preventDefault();
      }}
    >
      <div className={styles.menuRow}>
        <MenuBar menus={menus} lastToolbar={!settings.showsToolbar} />
        {showsMaximized && (
          <div className={styles.childButtons}>
            <button type="button" tabIndex={-1} aria-label={t('childMinimize')} onClick={() => updateChild(active, { isMinimized: true })}>
              <WindowControlIcon type="minimize" />
            </button>
            <button type="button" tabIndex={-1} aria-label={t('childRestore')} onClick={() => setIsMaximized(false)}>
              <WindowControlIcon type="restore" />
            </button>
          </div>
        )}
      </div>
      {settings.showsToolbar && (
        <WindowToolbar lastToolbar>
          {tool('connect', true, () => setOpen({ kind: 'connect' }))}
          {tool('disconnect', false, () => {})}
          <span className={styles.gap} />
          {tool('share', canCopy && !page.isShared, () => setOpen({ kind: 'share' }))}
          {tool('unshare', canCopy && page.isShared, () => setShared(false))}
          <span className={styles.gap} />
          {tool('copy', canCopy, copy)}
          {tool('paste', true, () => void askPaste())}
          {tool('remove', canRemove, remove)}
          <span className={styles.gap} />
          {VIEWS.map((name) => (
            <React.Fragment key={name}>{tool(name, isAlbum && (name !== 'page' || page !== undefined), () => change({ view: name }), isAlbum && view === name)}</React.Fragment>
          ))}
        </WindowToolbar>
      )}
      <div ref={areaRef} className={styles.area}>
        {children.map((child) => (
          <ChildWindow
            key={child.id}
            child={child}
            title={title(child.id)}
            icon={child.id === 'album' ? AlbumIcon : ClipboardIcon}
            isActive={active === child.id && isWindowActive}
            isMaximized={isMaximized}
            zIndex={order.indexOf(child.id) + 1}
            area={area}
            onActivate={() => activate(child.id)}
            onMove={(rect) => updateChild(child.id, { rect })}
            onMinimize={() => updateChild(child.id, { isMinimized: true })}
            onMaximize={() => setIsMaximized(true)}
            onRestore={() => updateChild(child.id, { isMinimized: false })}
          >
            {views[child.id]}
          </ChildWindow>
        ))}
      </div>
      {settings.showsStatusBar && (
        <WindowStatusBar>
          <StatusBarItem>{status ?? ''}</StatusBarItem>
          <StatusBarItem style={{ flex: '0 0 110px' }}>{isAlbum ? pageStatus : ''}</StatusBarItem>
        </WindowStatusBar>
      )}

      {open?.kind === 'paste' && (
        <PasteDialog windowId={windowId} onPaste={(name, isShared) => (findPage(pages, name) ? setOpen({ kind: 'replace', name, isShared }) : paste(name, isShared))} onClose={dismiss} />
      )}
      {open?.kind === 'replace' && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="warning"
          message={t('exists')}
          confirmLabel={t('yes')}
          onConfirm={() => paste(open.name, open.isShared)}
          denyLabel={t('no')}
          onDeny={() => setOpen({ kind: 'paste' })}
        />
      )}
      {open?.kind === 'share' && page && <ShareDialog windowId={windowId} name={page.name} onShare={() => setShared(true)} onClose={dismiss} />}
      {open?.kind === 'connect' && <ConnectDialog windowId={windowId} onStatus={setStatus} onClose={dismiss} />}
      {open?.kind === 'removePage' && page && (
        <MessageBox windowId={windowId} title={t('removeTitle')} icon="question" message={t('removePage', { name: page.name })} confirmLabel="OK" onConfirm={removePage} cancelLabel={t('cancel')} onCancel={dismiss} />
      )}
      {(open?.kind === 'clear' || open?.kind === 'load') && (
        <MessageBox
          windowId={windowId}
          title={t('clearTitle')}
          icon="question"
          message={t('clear')}
          confirmLabel={t('yes')}
          onConfirm={() => {
            if (open.kind === 'load') return load(open.path);
            putInClipboard(null);
            dismiss();
          }}
          denyLabel={t('no')}
          onDeny={dismiss}
        />
      )}
      {(open?.kind === 'open' || open?.kind === 'save') && (
        <FileDialog
          windowId={windowId}
          mode={open.kind}
          initialName={open.kind === 'save' ? 'album.clp' : ''}
          filters={[{ label: t('fileType'), extensions: ['clp'] }]}
          onSelect={(path) => {
            if (open.kind === 'save') save(path);
            else if (content) setOpen({ kind: 'load', path });
            else load(path);
          }}
          onClose={dismiss}
        />
      )}
      {open?.kind === 'message' && <MessageBox windowId={windowId} title={t('title')} icon="error" message={open.text} confirmLabel="OK" onConfirm={dismiss} />}
      {open?.kind === 'about' && <AboutDialog windowId={windowId} title={t('aboutTitle')} program={t('title')} icon={ClipBookIcon} onClose={dismiss} />}
    </div>
  );
};
