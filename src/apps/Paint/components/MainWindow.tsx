import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './paint.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useFsStore } from '@/common/fs';
import { useDisplayStore, WallpaperPosition } from '@/common/stores/displayStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { ColorDialog } from '@/components/organisms/ColorDialog/ColorDialog';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { DocumentLaunchArgs, useFileDocument } from '@/components/organisms/FileDialog/useFileDocument';
import { usePrinting } from '@/components/organisms/Printing/usePrinting';
import PaintIcon from '@/assets/icons/paint.svg';

import { Bitmap, monochromeOf, parseColor, Point, skewBitmap, stretchBitmap, toMonochrome } from '../bitmap';
import { blankSheet, decodeImage, readImageFile, toCanvas, writeImageFile } from '../imageFile';
import { PaintDocument } from '../paintDocument';
import { DEFAULT_TEXT_FONT } from '../textTool';
import { DEFAULT_SETTINGS, PALETTE, Tool } from '../tools';
import { ColorBox } from './ColorBox';
import { PaintCanvas } from './PaintCanvas';
import { AttributesDialog, FlipDialog, StretchDialog, ZoomDialog } from './PaintDialogs';
import { FullImage, TextToolbar, Thumbnail } from './PaintPanels';
import { Toolbox } from './Toolbox';

type OpenDialog = 'attributes' | 'flip' | 'stretch' | 'zoom' | 'about' | 'copyTo' | 'pasteFrom';

/** Question posée avant d'agrandir la feuille ou de perdre ses couleurs. */
interface Question {
  text: string;
  onYes: () => void;
  onNo?: () => void;
}

/** Paint de Windows XP. */
export const PaintMainWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t, i18n } = useTranslation('Paint');
  const { t: tCommon } = useTranslation();
  const [doc] = useState(() => new PaintDocument(blankSheet()));
  useSyncExternalStore(doc.subscribe, doc.getVersion);

  const [tool, setTool] = useState<Tool>('pencil');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [foreground, setForeground] = useState('#000000');
  const [background, setBackground] = useState('#ffffff');
  const [palette, setPalette] = useState(PALETTE);
  const [zoom, setZoom] = useState(1);
  const [bars, setBars] = useState({ toolbox: true, colorBox: true, statusBar: true, grid: false, thumbnail: false, textToolbar: true });
  const [textFont, setTextFont] = useState(DEFAULT_TEXT_FONT);
  const [hasTextBox, setHasTextBox] = useState(false);
  const [isFullImage, setIsFullImage] = useState(false);
  const [isMonochrome, setIsMonochrome] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectionMenu, setSelectionMenu] = useState<Point | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [pointer, setPointer] = useState<{ point: Point | null; size: { width: number; height: number } | null }>({
    point: null,
    size: null,
  });
  /** Couleur à choisir : le premier plan, ou une case de la palette. */
  const [editedColor, setEditedColor] = useState<'foreground' | number | null>(null);

  const filters = [
    { label: t('filter.bitmap'), extensions: ['bmp'] },
    { label: t('filter.jpeg'), extensions: ['jpg', 'jpeg'] },
    { label: t('filter.gif'), extensions: ['gif'] },
    { label: t('filter.png'), extensions: ['png'] },
    { label: t('filter.images'), extensions: ['bmp', 'jpg', 'jpeg', 'gif', 'png'] },
  ];
  const file = useFileDocument({
    windowId,
    program: tCommon('apps.paint'),
    untitled: t('untitled'),
    extension: 'bmp',
    filters,
    openFilter: 4,
    initialPath: args?.path || null,
    initialDirectory: SPECIAL_PATHS.myPictures,
    isModified: doc.isModified,
    unsavedMessage: (name) => t('unsaved', { name }),
    load: async (path) => {
      doc.open(path === null ? blankSheet() : await readImageFile(path));
      setIsMonochrome(false);
    },
    write: (path) => {
      doc.deselect();
      writeImageFile(path, doc.bitmap);
      doc.markSaved();
    },
    getDraft: () => {
      doc.deselect();
      return toCanvas(doc.bitmap).toDataURL();
    },
  });

  const printing = usePrinting({
    windowId,
    name: file.name,
    getHtml: () => {
      doc.deselect();
      return `<img alt="" src="${toCanvas(doc.bitmap).toDataURL()}">`;
    },
  });

  // L'image du lancement se décode après l'ouverture de la fenêtre.
  const initialPath = args?.path;
  const draft = args?.draft;
  const { showMessage } = file;
  const showMessageRef = useRef(showMessage);
  showMessageRef.current = showMessage;
  useEffect(() => {
    if (!initialPath && !draft) return;
    (draft ? decodeImage(draft) : readImageFile(initialPath!)).then(
      (bitmap) => {
        doc.open(bitmap);
        doc.isModified = draft !== undefined;
        doc.refresh();
      },
      () => showMessageRef.current(t('unreadable', { path: initialPath }), 'error')
    );
  }, [initialPath, draft, doc, t]);

  const changeBackground = (color: string) => {
    setBackground(color);
    doc.background = parseColor(color);
    doc.refresh();
  };

  const toggle = (bar: keyof typeof bars) => setBars({ ...bars, [bar]: !bars[bar] });

  // --- Edition ---------------------------------------------------------------

  const copy = () => {
    const pixels = doc.copySelection();
    doc.refresh();
    // Le Presse-papiers du navigateur aussi, s'il l'accepte.
    if (pixels && typeof ClipboardItem !== 'undefined') {
      toCanvas(pixels).toBlob((blob) => {
        if (blob) navigator.clipboard?.write([new ClipboardItem({ [blob.type]: blob })]).catch(() => {});
      });
    }
  };

  const cut = () => {
    copy();
    doc.deleteSelection();
  };

  /** Colle une image ; plus grande que la feuille, Paint demande s'il faut l'agrandir. */
  const pasteBitmap = (pixels?: Bitmap) => {
    setTool('select');
    const put = (canGrow: boolean) => doc.pasteImage(pixels, undefined, canGrow);
    if (doc.outgrows(pixels)) setQuestion({ text: t('grow'), onYes: () => put(true), onNo: () => put(false) });
    else put(true);
  };
  const paste = () => pasteBitmap();
  const pasteRef = useRef(pasteBitmap);
  pasteRef.current = pasteBitmap;

  /** « Copier vers… » : la sélection, dans un fichier à part. */
  const copyTo = (path: string) => {
    closeDialog();
    if (doc.selection) writeImageFile(path, doc.selection.pixels);
  };

  const pasteFrom = (path: string) => {
    closeDialog();
    readImageFile(path).then(pasteBitmap, () => showMessage(t('unreadable', { path }), 'error'));
  };

  const changeAttributes = (width: number, height: number, toMono: boolean) => {
    const resize = () => {
      if (width !== doc.bitmap.width || height !== doc.bitmap.height) doc.resize(width, height);
    };
    if (!toMono || isMonochrome) {
      setIsMonochrome(toMono);
      resize();
      return;
    }
    setQuestion({
      text: t('toMono'),
      onYes: () => {
        doc.deselect();
        doc.apply(toMonochrome);
        setForeground(monochromeOf(foreground));
        changeBackground(monochromeOf(background));
        setIsMonochrome(true);
        resize();
      },
    });
  };

  // Ctrl+V : une image copiée hors de Windows passe avant le Presse-papiers de Paint.
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const { windows } = useWindowsStore.getState();
      if (!windows.some((window) => window.id === windowId && window.isActive)) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea')) return;
      const image = Array.from(event.clipboardData?.files ?? []).find(({ type }) => type.startsWith('image/'));
      if (!image || PaintDocument.hasClipboard) {
        pasteRef.current();
        return;
      }
      const url = URL.createObjectURL(image);
      decodeImage(url)
        .then((bitmap) => {
          pasteRef.current(bitmap);
          tried('paint-coller-image-reelle');
        })
        .finally(() => URL.revokeObjectURL(url));
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [windowId]);

  const setAsWallpaper = (position: WallpaperPosition) => {
    const apply = (path: string) => {
      useDisplayStore.getState().change({ wallpaper: path, position });
      tried('paint-papier-peint');
    };
    if (file.path === null || doc.isModified) file.save(apply);
    else apply(file.path);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest('input, textarea, [role="dialog"]')) return;
    const { selection } = doc;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const shortcut = `${event.ctrlKey || event.metaKey ? 'ctrl+' : ''}${event.shiftKey ? 'shift+' : ''}${event.key.toLowerCase()}`;
    const action = {
      'ctrl+n': file.newDocument,
      'ctrl+o': file.openDocument,
      'ctrl+s': () => file.save(),
      'ctrl+p': printing.print,
      'ctrl+z': () => doc.undo(),
      'ctrl+y': () => doc.redo(),
      'ctrl+x': cut,
      'ctrl+c': copy,
      'ctrl+a': () => {
        setTool('select');
        doc.selectAll();
      },
      'ctrl+r': () => setDialog('flip'),
      'ctrl+w': () => setDialog('stretch'),
      'ctrl+i': () => doc.transform('invert'),
      'ctrl+e': () => setDialog('attributes'),
      'ctrl+g': () => zoom >= 4 && toggle('grid'),
      'ctrl+t': () => toggle('toolbox'),
      'ctrl+l': () => toggle('colorBox'),
      'ctrl+f': () => setIsFullImage(true),
      'ctrl+pageup': () => setZoom(1),
      'ctrl+pagedown': () => setZoom(4),
      'ctrl+shift+n': () => !hasSelection && doc.clear(),
      delete: () => doc.deleteSelection(),
      escape: () => doc.deselect(),
      ...(selection && move && {
        [event.key.toLowerCase()]: () => doc.moveSelection({ x: selection.x + move[0], y: selection.y + move[1] }),
      }),
    }[shortcut];
    if (!action) return;
    event.preventDefault();
    action();
  };

  const hasSelection = doc.selection !== null;
  const closeDialog = () => setDialog(null);
  const { bitmap } = doc;
  const stat = file.path === null ? null : useFsStore.getState().stat(file.path);
  const colors = isMonochrome ? palette.map(monochromeOf) : palette;
  const openAttributes = () => setDialog('attributes');

  return (
    <div className={styles.paint} onKeyDown={handleKeyDown} tabIndex={-1}>
      <WindowToolbar variant="plain" lastToolbar>
        <WindowToolbarMenuButton label={t('menu.file.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.file.new')} info="Ctrl+N" onClick={file.newDocument} />
            <MenuItem label={t('menu.file.open')} info="Ctrl+O" onClick={file.openDocument} />
            <MenuItem label={t('menu.file.save')} info="Ctrl+S" onClick={() => file.save()} />
            <MenuItem label={t('menu.file.saveAs')} onClick={file.saveAs} />
            <MenuSeparator />
            <MenuItem label={t('menu.file.scan')} disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.file.preview')} onClick={printing.preview} />
            <MenuItem label={t('menu.file.pageSetup')} onClick={printing.setup} />
            <MenuItem label={t('menu.file.print')} info="Ctrl+P" onClick={printing.print} />
            <MenuSeparator />
            <MenuItem label={t('menu.file.send')} disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.file.wallpaperTiled')} onClick={() => setAsWallpaper('tile')} />
            <MenuItem label={t('menu.file.wallpaperCentered')} onClick={() => setAsWallpaper('center')} />
            <MenuSeparator />
            {file.recent.length === 0 && <MenuItem label={t('menu.file.recent')} disabled />}
            {file.recent.map((path, index) => (
              <MenuItem key={path} label={`${index + 1} ${path.split('\\').pop()}`} onClick={() => file.openRecent(path)} />
            ))}
            <MenuSeparator />
            <MenuItem label={t('menu.file.exit')} info="Alt+F4" onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.edit.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.edit.undo')} info="Ctrl+Z" disabled={!doc.canUndo} onClick={() => doc.undo()} />
            <MenuItem label={t('menu.edit.redo')} info="Ctrl+Y" disabled={!doc.canRedo} onClick={() => doc.redo()} />
            <MenuSeparator />
            <MenuItem label={t('menu.edit.cut')} info="Ctrl+X" disabled={!hasSelection} onClick={cut} />
            <MenuItem label={t('menu.edit.copy')} info="Ctrl+C" disabled={!hasSelection} onClick={copy} />
            <MenuItem label={t('menu.edit.paste')} info="Ctrl+V" disabled={!PaintDocument.hasClipboard} onClick={paste} />
            <MenuItem label={t('menu.edit.clearSelection')} info={t('menu.edit.deleteKey')} disabled={!hasSelection} onClick={() => doc.deleteSelection()} />
            <MenuItem
              label={t('menu.edit.selectAll')}
              info="Ctrl+A"
              onClick={() => {
                setTool('select');
                doc.selectAll();
              }}
            />
            <MenuSeparator />
            <MenuItem label={t('menu.edit.copyTo')} disabled={!hasSelection} onClick={() => setDialog('copyTo')} />
            <MenuItem label={t('menu.edit.pasteFrom')} onClick={() => setDialog('pasteFrom')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.view.label')}>
          <FloatingMenu>
            <MenuItem label={t('toolbox')} info="Ctrl+T" mark={bars.toolbox && 'check'} onClick={() => toggle('toolbox')} />
            <MenuItem label={t('color.palette')} info="Ctrl+L" mark={bars.colorBox && 'check'} onClick={() => toggle('colorBox')} />
            <MenuItem label={t('menu.view.statusBar')} mark={bars.statusBar && 'check'} onClick={() => toggle('statusBar')} />
            <MenuItem label={t('menu.view.textToolbar')} mark={hasTextBox && bars.textToolbar && 'check'} disabled={!hasTextBox} onClick={() => toggle('textToolbar')} />
            <MenuSeparator />
            <MenuItem label={t('menu.view.zoom')}>
              <FloatingMenu>
                <MenuItem label={t('menu.view.normal')} info={t('menu.view.normalKey')} disabled={zoom === 1} onClick={() => setZoom(1)} />
                <MenuItem label={t('menu.view.large')} info={t('menu.view.largeKey')} disabled={zoom === 4} onClick={() => setZoom(4)} />
                <MenuItem label={t('menu.view.custom')} onClick={() => setDialog('zoom')} />
                <MenuSeparator />
                <MenuItem label={t('menu.view.grid')} info="Ctrl+G" mark={bars.grid && 'check'} disabled={zoom < 4} onClick={() => toggle('grid')} />
                <MenuItem label={t('menu.view.thumbnail')} mark={bars.thumbnail && 'check'} disabled={zoom === 1} onClick={() => toggle('thumbnail')} />
              </FloatingMenu>
            </MenuItem>
            <MenuItem label={t('menu.view.bitmap')} info="Ctrl+F" onClick={() => setIsFullImage(true)} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.image.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.image.flip')} info="Ctrl+R" onClick={() => setDialog('flip')} />
            <MenuItem label={t('menu.image.stretch')} info="Ctrl+W" onClick={() => setDialog('stretch')} />
            <MenuItem label={t('menu.image.invert')} info="Ctrl+I" onClick={() => doc.transform('invert')} />
            <MenuItem label={t('menu.image.attributes')} info="Ctrl+E" onClick={openAttributes} />
            <MenuItem label={t('menu.image.clear')} info={t('menu.image.clearKey')} disabled={hasSelection} onClick={() => doc.clear()} />
            <MenuItem
              label={t('menu.image.opaque')}
              mark={!doc.isTransparent && 'check'}
              onClick={() => {
                doc.isTransparent = !doc.isTransparent;
                doc.refresh();
              }}
            />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.colors.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.colors.edit')} onClick={() => setEditedColor('foreground')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={tCommon('helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.help.topics')} onClick={() => openHelp('paint')} />
            <MenuSeparator />
            <MenuItem label={t('menu.help.about')} onClick={() => setDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>

      <div className={styles.workspace}>
        {bars.toolbox && (
          <Toolbox
            tool={tool}
            onToolChange={setTool}
            settings={settings}
            onSettingsChange={(changes) => setSettings({ ...settings, ...changes })}
            isTransparent={doc.isTransparent}
            onTransparentChange={(isTransparent) => {
              doc.isTransparent = isTransparent;
              doc.refresh();
            }}
            zoom={zoom}
            onZoomChange={setZoom}
          />
        )}
        <div className={styles.desk}>
          <PaintCanvas
            document={doc}
            tool={tool}
            settings={settings}
            foreground={foreground}
            background={background}
            zoom={zoom}
            textFont={textFont}
            onTextBox={setHasTextBox}
            onSelectionMenu={setSelectionMenu}
            showGrid={bars.grid}
            onPickColor={(color, isBackground) => (isBackground ? changeBackground(color) : setForeground(color))}
            onMagnify={() => setZoom(zoom === 1 ? 4 : 1)}
            onPointer={(point, size) => setPointer({ point, size })}
          />
        </div>
        {bars.thumbnail && zoom > 1 && <Thumbnail bitmap={doc.render()} onClose={() => toggle('thumbnail')} />}
        {hasTextBox && bars.textToolbar && <TextToolbar font={textFont} onChange={setTextFont} onClose={() => toggle('textToolbar')} />}
      </div>

      {bars.colorBox && (
        <ColorBox
          palette={colors}
          foreground={foreground}
          background={background}
          onForeground={setForeground}
          onBackground={changeBackground}
          onPaletteEdit={setEditedColor}
        />
      )}
      {editedColor !== null && (
        <ColorDialog
          windowId={windowId}
          color={editedColor === 'foreground' ? foreground : palette[editedColor]}
          onSelect={(color) => {
            if (editedColor !== 'foreground') setPalette(palette.map((entry, position) => (position === editedColor ? color : entry)));
            setForeground(color);
            setEditedColor(null);
          }}
          onClose={() => setEditedColor(null)}
        />
      )}

      {bars.statusBar && (
        <WindowStatusBar>
          <StatusBarItem>{t(`hint.${tool}`)}</StatusBarItem>
          <StatusBarItem className={styles.measure}>{pointer.point && `${pointer.point.x},${pointer.point.y}`}</StatusBarItem>
          <StatusBarItem className={styles.measure}>{pointer.size && `${pointer.size.width}x${pointer.size.height}`}</StatusBarItem>
        </WindowStatusBar>
      )}

      {dialog === 'attributes' && (
        <AttributesDialog
          windowId={windowId}
          width={bitmap.width}
          height={bitmap.height}
          isMonochrome={isMonochrome}
          saved={stat ? new Date(stat.modifiedAt).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' }) : undefined}
          diskSize={stat ? t('attributes.size', { size: stat.size.toLocaleString(i18n.language) }) : undefined}
          onSubmit={changeAttributes}
          onClose={closeDialog}
        />
      )}
      {dialog === 'flip' && (
        <FlipDialog windowId={windowId} onSubmit={(transform) => doc.transform(transform)} onClose={closeDialog} />
      )}
      {dialog === 'stretch' && (
        <StretchDialog
          windowId={windowId}
          onSubmit={({ stretchX, stretchY, skewX, skewY }) => {
            if (skewX !== 0 || skewY !== 0) tried('paint-incliner');
            doc.apply((source) => {
              const width = Math.max(1, Math.round((source.width * stretchX) / 100));
              const height = Math.max(1, Math.round((source.height * stretchY) / 100));
              const stretched = stretchBitmap(source, width, height);
              return skewX === 0 && skewY === 0 ? stretched : skewBitmap(stretched, skewX, skewY, doc.background);
            });
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === 'zoom' && <ZoomDialog windowId={windowId} zoom={zoom} onSubmit={setZoom} onClose={closeDialog} />}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.help.about')} program={tCommon('apps.paint')} icon={PaintIcon} onClose={closeDialog} />
      )}
      {(dialog === 'copyTo' || dialog === 'pasteFrom') && (
        <FileDialog
          windowId={windowId}
          mode={dialog === 'copyTo' ? 'save' : 'open'}
          initialName={dialog === 'copyTo' ? `${t('untitled')}.bmp` : ''}
          initialDirectory={SPECIAL_PATHS.myPictures}
          filters={filters}
          initialFilter={dialog === 'copyTo' ? 0 : 4}
          onSelect={dialog === 'copyTo' ? copyTo : pasteFrom}
          onClose={closeDialog}
        />
      )}
      {question && (
        <MessageBox
          windowId={windowId}
          title={tCommon('apps.paint')}
          icon="warning"
          message={question.text}
          confirmLabel={tCommon('dialog.yes')}
          onConfirm={() => {
            setQuestion(null);
            question.onYes();
          }}
          denyLabel={tCommon('dialog.no')}
          onDeny={() => {
            setQuestion(null);
            question.onNo?.();
          }}
        />
      )}
      {selectionMenu && (
        <ContextMenu x={selectionMenu.x} y={selectionMenu.y} onClose={() => setSelectionMenu(null)}>
          <MenuItem label={t('menu.edit.cut')} onClick={cut} />
          <MenuItem label={t('menu.edit.copy')} onClick={copy} />
          <MenuItem label={t('menu.edit.paste')} disabled={!PaintDocument.hasClipboard} onClick={paste} />
          <MenuItem label={t('menu.edit.clearSelection')} onClick={() => doc.deleteSelection()} />
          <MenuItem label={t('menu.edit.selectAll')} onClick={() => doc.selectAll()} />
          <MenuSeparator />
          <MenuItem label={t('menu.edit.copyTo')} onClick={() => setDialog('copyTo')} />
          <MenuItem label={t('menu.edit.pasteFrom')} onClick={() => setDialog('pasteFrom')} />
          <MenuSeparator />
          <MenuItem label={t('menu.image.flip')} onClick={() => setDialog('flip')} />
          <MenuItem label={t('menu.image.stretch')} onClick={() => setDialog('stretch')} />
          <MenuItem label={t('menu.image.invert')} onClick={() => doc.transform('invert')} />
        </ContextMenu>
      )}
      {isFullImage && <FullImage bitmap={doc.render()} onClose={() => setIsFullImage(false)} />}
      {printing.view}
      {printing.dialogs}
      {file.dialogs}
    </div>
  );
};
