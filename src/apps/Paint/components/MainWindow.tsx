import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './paint.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useDisplayStore, WallpaperPosition } from '@/common/stores/displayStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ColorDialog } from '@/components/organisms/ColorDialog/ColorDialog';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { DocumentLaunchArgs, useFileDocument } from '@/components/organisms/FileDialog/useFileDocument';
import PaintIcon from '@/assets/icons/paint.svg';

import { parseColor, Point, skewBitmap, stretchBitmap } from '../bitmap';
import { blankSheet, decodeImage, readImageFile, toCanvas, writeImageFile } from '../imageFile';
import { PaintDocument } from '../paintDocument';
import { DEFAULT_SETTINGS, PALETTE, Tool } from '../tools';
import { ColorBox } from './ColorBox';
import { PaintCanvas } from './PaintCanvas';
import { AttributesDialog, FlipDialog, StretchDialog, ZoomDialog } from './PaintDialogs';
import { Toolbox } from './Toolbox';

type OpenDialog = 'attributes' | 'flip' | 'stretch' | 'zoom' | 'about';

/** Paint de Windows XP. */
export const PaintMainWindow: React.FC<SingleWindowProps<DocumentLaunchArgs>> = ({ windowId, args }) => {
  const { t } = useTranslation('Paint');
  const { t: tCommon } = useTranslation();
  const [doc] = useState(() => new PaintDocument(blankSheet()));
  useSyncExternalStore(doc.subscribe, doc.getVersion);

  const [tool, setTool] = useState<Tool>('pencil');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [foreground, setForeground] = useState('#000000');
  const [background, setBackground] = useState('#ffffff');
  const [palette, setPalette] = useState(PALETTE);
  const [zoom, setZoom] = useState(1);
  const [bars, setBars] = useState({ toolbox: true, colorBox: true, statusBar: true, grid: false });
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [pointer, setPointer] = useState<{ point: Point | null; size: { width: number; height: number } | null }>({
    point: null,
    size: null,
  });
  /** Couleur à choisir : le premier plan, ou une case de la palette. */
  const [editedColor, setEditedColor] = useState<'foreground' | number | null>(null);

  const file = useFileDocument({
    windowId,
    program: tCommon('apps.paint'),
    untitled: t('untitled'),
    extension: 'bmp',
    filters: [
      { label: t('filter.bitmap'), extensions: ['bmp'] },
      { label: t('filter.jpeg'), extensions: ['jpg', 'jpeg'] },
      { label: t('filter.gif'), extensions: ['gif'] },
      { label: t('filter.png'), extensions: ['png'] },
      { label: t('filter.images'), extensions: ['bmp', 'jpg', 'jpeg', 'gif', 'png'] },
    ],
    openFilter: 4,
    initialPath: args?.path ?? null,
    initialDirectory: SPECIAL_PATHS.myPictures,
    isModified: doc.isModified,
    unsavedMessage: (name) => t('unsaved', { name }),
    load: async (path) => doc.open(path === null ? blankSheet() : await readImageFile(path)),
    write: (path) => {
      doc.deselect();
      writeImageFile(path, doc.bitmap);
      doc.markSaved();
    },
  });

  // L'image du lancement se décode après l'ouverture de la fenêtre.
  const initialPath = args?.path;
  const { showMessage } = file;
  const showMessageRef = useRef(showMessage);
  showMessageRef.current = showMessage;
  useEffect(() => {
    if (!initialPath) return;
    readImageFile(initialPath).then(
      (bitmap) => doc.open(bitmap),
      () => showMessageRef.current(t('unreadable', { path: initialPath }), 'error')
    );
  }, [initialPath, doc, t]);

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

  const paste = () => {
    setTool('select');
    doc.pasteImage();
  };

  // Ctrl+V : une image copiée hors de Windows passe avant le Presse-papiers de Paint.
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const { windows } = useWindowsStore.getState();
      if (!windows.some((window) => window.id === windowId && window.isActive)) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea')) return;
      const image = Array.from(event.clipboardData?.files ?? []).find(({ type }) => type.startsWith('image/'));
      setTool('select');
      if (!image || PaintDocument.hasClipboard) {
        doc.pasteImage();
        return;
      }
      const url = URL.createObjectURL(image);
      decodeImage(url)
        .then((bitmap) => doc.pasteImage(bitmap))
        .finally(() => URL.revokeObjectURL(url));
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [windowId, doc]);

  const setAsWallpaper = (position: WallpaperPosition) => {
    const apply = (path: string) => useDisplayStore.getState().change({ wallpaper: path, position });
    if (file.path === null || doc.isModified) file.save(apply);
    else apply(file.path);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest('input, textarea, [role="dialog"]')) return;
    const { selection } = doc;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const shortcut = `${event.ctrlKey || event.metaKey ? 'ctrl+' : ''}${event.key.toLowerCase()}`;
    const action = {
      'ctrl+n': file.newDocument,
      'ctrl+o': file.openDocument,
      'ctrl+s': () => file.save(),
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
      'ctrl+g': () => toggle('grid'),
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
            <MenuItem label={t('menu.file.print')} info="Ctrl+P" disabled />
            <MenuSeparator />
            <MenuItem label={t('menu.file.wallpaperTiled')} onClick={() => setAsWallpaper('tile')} />
            <MenuItem label={t('menu.file.wallpaperCentered')} onClick={() => setAsWallpaper('center')} />
            <MenuSeparator />
            <MenuItem label={t('menu.file.exit')} onClick={() => useWindowsStore.getState().requestCloseWindow(windowId)} />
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
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.view.label')}>
          <FloatingMenu>
            <MenuItem label={t('toolbox')} mark={bars.toolbox && 'check'} onClick={() => toggle('toolbox')} />
            <MenuItem label={t('color.palette')} mark={bars.colorBox && 'check'} onClick={() => toggle('colorBox')} />
            <MenuItem label={t('menu.view.statusBar')} mark={bars.statusBar && 'check'} onClick={() => toggle('statusBar')} />
            <MenuSeparator />
            <MenuItem label={t('menu.view.zoom')}>
              <FloatingMenu>
                <MenuItem label={t('menu.view.normal')} mark={zoom === 1 && 'bullet'} onClick={() => setZoom(1)} />
                <MenuItem label={t('menu.view.large')} mark={zoom === 4 && 'bullet'} onClick={() => setZoom(4)} />
                <MenuItem label={t('menu.view.custom')} onClick={() => setDialog('zoom')} />
                <MenuSeparator />
                <MenuItem label={t('menu.view.grid')} info="Ctrl+G" mark={bars.grid && 'check'} disabled={zoom < 4} onClick={() => toggle('grid')} />
              </FloatingMenu>
            </MenuItem>
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.image.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.image.flip')} info="Ctrl+R" onClick={() => setDialog('flip')} />
            <MenuItem label={t('menu.image.stretch')} info="Ctrl+W" onClick={() => setDialog('stretch')} />
            <MenuItem label={t('menu.image.invert')} info="Ctrl+I" onClick={() => doc.transform('invert')} />
            <MenuItem label={t('menu.image.attributes')} info="Ctrl+E" onClick={() => setDialog('attributes')} />
            <MenuItem label={t('menu.image.clear')} disabled={hasSelection} onClick={() => doc.clear()} />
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
            showGrid={bars.grid}
            onPickColor={(color, isBackground) => (isBackground ? changeBackground(color) : setForeground(color))}
            onMagnify={() => setZoom(zoom === 1 ? 4 : 1)}
            onPointer={(point, size) => setPointer({ point, size })}
          />
        </div>
      </div>

      {bars.colorBox && (
        <ColorBox
          palette={palette}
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
          onSubmit={(width, height) => doc.resize(width, height)}
          onClose={closeDialog}
        />
      )}
      {dialog === 'flip' && (
        <FlipDialog windowId={windowId} onSubmit={(transform) => doc.transform(transform)} onClose={closeDialog} />
      )}
      {dialog === 'stretch' && (
        <StretchDialog
          windowId={windowId}
          onSubmit={({ stretchX, stretchY, skewX, skewY }) =>
            doc.apply((source) => {
              const width = Math.max(1, Math.round((source.width * stretchX) / 100));
              const height = Math.max(1, Math.round((source.height * stretchY) / 100));
              const stretched = stretchBitmap(source, width, height);
              return skewX === 0 && skewY === 0 ? stretched : skewBitmap(stretched, skewX, skewY, doc.background);
            })
          }
          onClose={closeDialog}
        />
      )}
      {dialog === 'zoom' && <ZoomDialog windowId={windowId} zoom={zoom} onSubmit={setZoom} onClose={closeDialog} />}
      {dialog === 'about' && (
        <AboutDialog windowId={windowId} title={t('menu.help.about')} program={tCommon('apps.paint')} icon={PaintIcon} onClose={closeDialog} />
      )}
      {file.dialogs}
    </div>
  );
};
