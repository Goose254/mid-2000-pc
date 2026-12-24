import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Desktop.module.scss';

import type { ExplorerItem } from '@/apps/Explorer/items';
import type { PropertiesTab } from '@/apps/Explorer/useExplorer';
import { canShare } from '@/components/organisms/PropertiesDialog/sharing';
import { openPath } from '@/apps/openPath';
import { useFsStore } from '@/common/fs';
import {
  createEntry,
  createShortcuts,
  deleteQuestion,
  emptyRecycleBin,
  fsErrorMessage,
  renameEntry,
  requestDeletion,
  NewEntryKind,
} from '@/common/fs/operations';
import { useUndoStore } from '@/common/fs/undoStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { findDropTarget, useFileDragStore } from '@/common/stores/fileDragStore';
import { isCutPath, useFileClipboardStore } from '@/common/stores/fileClipboardStore';
import { dropOperation, startTransfer, useFileJobsStore } from '@/common/stores/fileJobsStore';
import { tried } from '@/common/tips/triedStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { DesktopIcon } from '@/components/atoms/DesktopIcon/DesktopIcon';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { ArchiveItem } from '@/apps/Explorer/components/ArchiveItem';
import { skipNextContextMenu } from '@/components/organisms/FileDrag/startFileDrag';
import { SendToMenu } from '@/components/organisms/FileMenu/SendToMenu';
import { FileMenuItems } from '@/components/organisms/FileMenu/FileMenuItems';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { PropertiesDialog } from '@/components/organisms/PropertiesDialog/PropertiesDialog';
import { DesktopContextMenu, DesktopSortKey } from './DesktopContextMenu';
import {
  arrangeInOrder,
  Cell,
  cellAt,
  CELL_HEIGHT,
  CELL_WIDTH,
  getGridBounds,
  IconLayout,
  layoutIcons,
  moveIcons,
  neighbourIcon,
  readingOrder,
} from './iconGrid';
import { DESKTOP_PATH, DesktopItem, fileIconId, RECYCLE_BIN_ID, useDesktopItems } from './useDesktopItems';

const POSITIONS_KEY = 'desktop-icon-positions-v1';
const SETTINGS_KEY = 'mid-2000-pc-desktop-v1';
const DRAG_THRESHOLD = 4;
/** Attente avant de renommer : le temps d'un éventuel double-clic (ms). */
const SLOW_CLICK_MS = 500;

interface DesktopSettings {
  autoArrange: boolean;
  showIcons: boolean;
}

interface Message {
  title: string;
  text: string;
  icon: 'warning' | 'error';
  onConfirm?: () => void;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const isCell = (value: unknown): value is Cell =>
  typeof (value as Cell | null)?.col === 'number' && typeof (value as Cell).row === 'number';

const loadPositions = (): IconLayout =>
  Object.fromEntries(Object.entries(readStored(POSITIONS_KEY) ?? {}).filter(([, cell]) => isCell(cell)));

const isArrowKey = (key: string): key is 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' =>
  ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);

/** Les icônes du bureau : sélection, déplacement, clavier et menus contextuels. */
export const DesktopIcons: React.FC = () => {
  const { t } = useTranslation();
  const areaRef = useRef<HTMLDivElement>(null);
  const items = useDesktopItems();
  const clipboard = useFileClipboardStore((state) => state.clipboard);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [positions, setPositions] = useState(loadPositions);
  const [settings, setSettings] = useState<DesktopSettings>(() => ({
    autoArrange: false,
    showIcons: true,
    ...(readStored(SETTINGS_KEY) as Partial<DesktopSettings> | null),
  }));
  const [selection, setSelection] = useState<string[]>([]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [marquee, setMarquee] = useState<Rect | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; item: DesktopItem | null } | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [properties, setProperties] = useState<{ target: ExplorerItem | 'recycleBin'; tab?: PropertiesTab } | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const bounds = useMemo(() => getGridBounds(size.width, size.height), [size]);
  const layout = useMemo(() => {
    const ids = items.map((item) => item.id);
    const placed = layoutIcons(ids, positions, bounds);
    return settings.autoArrange ? arrangeInOrder(readingOrder(ids, placed), bounds) : placed;
  }, [items, positions, bounds, settings.autoArrange]);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const measure = () => setSize({ width: area.clientWidth, height: area.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  // Une icône garde sa première place : supprimer une voisine ne la déplace pas.
  useEffect(() => {
    if (size.width === 0 || items.every((item) => positions[item.id])) return;
    setPositions((current) => ({ ...layout, ...current }));
  }, [size.width, items, positions, layout]);

  useEffect(() => writeStored(POSITIONS_KEY, positions), [positions]);
  useEffect(() => writeStored(SETTINGS_KEY, settings), [settings]);

  // Cliquer ailleurs (fenêtre, barre des tâches) désélectionne les icônes.
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!areaRef.current?.contains(target) && !target.closest('[data-popup]')) setSelection([]);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const select = (ids: string[], focused = ids[ids.length - 1] ?? null) => {
    setSelection(ids);
    setFocusedId(focused);
  };

  const selectedItems = items.filter((item) => selection.includes(item.id));
  const selectedPaths = selectedItems.flatMap((item) => (item.path === null ? [] : [item.path]));

  // --- Actions ---------------------------------------------------------------

  const open = (item: DesktopItem) => {
    setSelection([]);
    if (item.path === null) {
      item.launch?.();
      return;
    }
    const result = openPath(item.path);
    if (result !== 'opened') {
      setMessage({ title: item.label, text: t(`files.${result}`, { name: item.label }), icon: 'error' });
    }
  };

  const deleteFiles = (paths: string[], permanently = false) =>
    requestDeletion(paths, permanently, setMessage, () => setSelection([]));

  const askEmptyRecycleBin = () =>
    setMessage({
      ...deleteQuestion(useFsStore.getState().trash.map((item) => item.node.name), true),
      icon: 'warning',
      onConfirm: emptyRecycleBin,
    });

  const setClipboard = (op: 'copy' | 'cut') => {
    if (selectedPaths.length > 0) useFileClipboardStore.getState().setClipboard({ paths: selectedPaths, op });
  };

  const showPasteError = (error: string | null) => {
    if (error) setMessage({ title: t('files.pasteErrorTitle'), text: error, icon: 'error' });
  };
  const paste = () => {
    if (!clipboard) return;
    if (clipboard.op === 'cut') useFileClipboardStore.getState().setClipboard(null);
    startTransfer(clipboard.paths, DESKTOP_PATH, clipboard.op === 'cut' ? 'move' : 'copy', showPasteError);
  };

  const undo = () => {
    try {
      useUndoStore.getState().undoLast();
    } catch (error) {
      setMessage({ title: t('files.undoErrorTitle'), text: fsErrorMessage(error), icon: 'error' });
    }
  };

  const create = (kind: NewEntryKind, x: number, y: number) => {
    const id = fileIconId(createEntry(DESKTOP_PATH, kind));
    // La nouvelle icône apparaît là où on a cliqué.
    setPositions((current) => ({ ...current, [id]: cellAt(x, y, bounds) }));
    select([id]);
    setRenamingId(id);
  };

  const rename = (id: string, input: string) => {
    setRenamingId(null);
    areaRef.current?.focus();
    const item = items.find((candidate) => candidate.id === id);
    const typed = input.trim();
    if (!item?.path || typed === '' || typed === item.label) return;
    // L'extension masquée n'est pas perdue.
    const name = typed + item.name.slice(item.label.length);
    try {
      const renamedId = fileIconId(renameEntry(item.path, name));
      setPositions(({ [id]: cell, ...others }) => ({ ...others, [renamedId]: cell }));
      select([renamedId]);
    } catch (error) {
      setMessage({ title: t('files.renameErrorTitle'), text: `${name} : ${fsErrorMessage(error)}`, icon: 'error' });
    }
  };

  const arrangeBy = (key: DesktopSortKey) => {
    const compare: Record<DesktopSortKey, (a: DesktopItem, b: DesktopItem) => number> = {
      name: () => 0,
      size: (a, b) => a.size - b.size,
      type: (a, b) => a.typeLabel.localeCompare(b.typeLabel),
      modified: (a, b) => b.modifiedAt - a.modifiedAt,
    };
    const shortcuts = items.filter((item) => item.path === null);
    const files = items
      .filter((item) => item.path !== null)
      .sort((a, b) => compare[key](a, b) || a.label.localeCompare(b.label));
    setPositions(arrangeInOrder([...shortcuts, ...files].map((item) => item.id), bounds));
  };

  // Second clic sur le nom d'une icône déjà sélectionnée : elle se renomme, sauf double-clic.
  const renameTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(renameTimer.current), []);

  const refresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 80);
  };

  // --- Souris et doigt -------------------------------------------------------

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const area = areaRef.current;
    if (!area || renamingId) return;
    const id = (event.target as Element).closest<HTMLElement>('[data-icon-id]')?.dataset.iconId;
    const isToggling = event.ctrlKey || event.metaKey;
    clearTimeout(renameTimer.current);
    const clicked = items.find((item) => item.id === id);
    const canRename =
      document.activeElement === area &&
      clicked !== undefined &&
      clicked.path !== null &&
      selection.length === 1 &&
      selection[0] === id &&
      (event.target as Element).closest('[data-item-name]') !== null;
    area.focus({ preventScroll: true });

    if (id && isToggling && event.button === 0) {
      select(selection.includes(id) ? selection.filter((other) => other !== id) : [...selection, id], id);
      return;
    }
    const dragged = id && selection.includes(id) ? selection : id ? [id] : [];
    if (dragged.length > 0) select(dragged, id);
    else if (!isToggling) select([]);
    const isRightButton = event.button === 2;
    // Au bouton droit, on ne tire que des fichiers : le menu demande quoi en faire.
    if (event.button !== 0 && (!isRightButton || dragged.length === 0)) return;

    const kept = isToggling ? selection : [];
    const origin = area.getBoundingClientRect();
    const start = { x: event.clientX - origin.left, y: event.clientY - origin.top };
    let moved = false;
    let offset = { dx: 0, dy: 0 };
    const files = items.filter((item) => dragged.includes(item.id)).flatMap((item) => item.path ?? []);
    area.setPointerCapture(event.pointerId);
    const isCopying = (pointer: PointerEvent): boolean => {
      const target = findDropTarget(pointer.clientX, pointer.clientY);
      return target?.kind === 'program' || (target?.kind === 'folder' && dropOperation(files, target.path, pointer) === 'copy');
    };

    const handleMove = (move: PointerEvent) => {
      const x = Math.max(0, Math.min(size.width, move.clientX - origin.left));
      const y = Math.max(0, Math.min(size.height, move.clientY - origin.top));
      moved ||= Math.hypot(x - start.x, y - start.y) >= DRAG_THRESHOLD;
      if (!moved) return;

      if (id) {
        offset = { dx: x - start.x, dy: y - start.y };
        setDrag(offset);
        // Au-dessus d'une fenêtre, les icônes du bureau sont cachées : une
        // icône translucide prend le relais.
        const isOverWindow = document.elementFromPoint(move.clientX, move.clientY)?.closest('[data-window-id]');
        const icon = items.find((item) => item.id === id)?.icon ?? '';
        useFileDragStore.getState().setDrag(
          isOverWindow && files.length > 0
            ? { icon, count: files.length, x: move.clientX, y: move.clientY, isCopy: !isRightButton && isCopying(move) }
            : null
        );
        return;
      }
      const rect = {
        left: Math.min(start.x, x),
        top: Math.min(start.y, y),
        right: Math.max(start.x, x),
        bottom: Math.max(start.y, y),
      };
      setMarquee(rect);
      const touched = items
        .map((item) => item.id)
        .filter((candidate) => {
          // Une marge : la case est plus grande que l'icône dessinée.
          const left = layout[candidate].col * CELL_WIDTH + 12;
          const top = layout[candidate].row * CELL_HEIGHT + 5;
          return (
            left < rect.right && left + CELL_WIDTH - 24 > rect.left && top < rect.bottom && top + 55 > rect.top
          );
        });
      select([...new Set([...kept, ...touched])]);
      if (touched.length > 1) tried('selection-au-lasso');
    };

    const handleEnd = (end: PointerEvent) => {
      area.removeEventListener('pointermove', handleMove);
      area.removeEventListener('pointerup', handleEnd);
      area.removeEventListener('pointercancel', handleEnd);
      setDrag(null);
      setMarquee(null);
      useFileDragStore.getState().setDrag(null);
      if (!id) return;
      if (!moved) {
        if (isRightButton) return;
        select([id]);
        if (canRename) renameTimer.current = setTimeout(() => setRenamingId(id), SLOW_CLICK_MS);
        return;
      }
      if (end.type === 'pointercancel') return;
      if (isRightButton) skipNextContextMenu();

      const target = findDropTarget(end.clientX, end.clientY);
      const isOnDesktop = target?.kind === 'folder' && target.path === DESKTOP_PATH;
      if (files.length > 0 && target?.kind === 'trash') {
        deleteFiles(files);
        return;
      }
      if (files.length > 0 && target?.kind === 'program') {
        target.accept(files);
        return;
      }
      if (files.length > 0 && target && !isOnDesktop) {
        if (target.kind !== 'folder') return;
        const { path: dir } = target;
        if (isRightButton) useFileJobsStore.getState().setDropMenu({ x: end.clientX, y: end.clientY, paths: files, dir, onDone: showPasteError });
        else startTransfer(files, dir, dropOperation(files, dir, end), showPasteError);
        return;
      }
      // Une fenêtre qui n'accepte pas de fichiers : les icônes ne bougent pas.
      if (!target) return;
      const delta = { col: Math.round(offset.dx / CELL_WIDTH), row: Math.round(offset.dy / CELL_HEIGHT) };
      setPositions((current) => ({ ...current, ...moveIcons(layout, dragged, delta, bounds) }));
    };

    area.addEventListener('pointermove', handleMove);
    area.addEventListener('pointerup', handleEnd);
    area.addEventListener('pointercancel', handleEnd);

    // Au doigt, un seul appui ouvre l'icône : le double appui n'est pas naturel.
    if (id && event.pointerType === 'touch') {
      const item = items.find((candidate) => candidate.id === id);
      area.addEventListener('pointerup', () => !moved && item && open(item), { once: true });
    }
  };

  const handleDoubleClick = (event: React.MouseEvent) => {
    clearTimeout(renameTimer.current);
    // La capture du pointeur fait de la zone la cible du clic : on relit la position.
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const id = target?.closest<HTMLElement>('[data-icon-id]')?.dataset.iconId;
    const item = items.find((candidate) => candidate.id === id);
    if (item && !renamingId) open(item);
  };

  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    if (renamingId) return;
    const id = (event.target as Element).closest<HTMLElement>('[data-icon-id]')?.dataset.iconId;
    setMenu({
      x: event.clientX,
      y: event.clientY,
      item: items.find((candidate) => candidate.id === id) ?? null,
    });
  };

  // --- Clavier ---------------------------------------------------------------

  const handleKeyDown = (event: React.KeyboardEvent) => {
    clearTimeout(renameTimer.current);
    if (renamingId || event.target !== areaRef.current || !settings.showIcons) return;
    const { key } = event;
    const letter = key.toLowerCase();

    if (event.ctrlKey || event.metaKey) {
      const action = {
        a: () => select(items.map((item) => item.id)),
        c: () => setClipboard('copy'),
        x: () => setClipboard('cut'),
        v: paste,
        z: undo,
      }[letter];
      if (!action) return;
      event.preventDefault();
      action();
      return;
    }

    if (isArrowKey(key)) {
      event.preventDefault();
      const next = focusedId && layout[focusedId] ? neighbourIcon(focusedId, key, layout) : items[0]?.id;
      if (next) select([next]);
    } else if (key === 'Enter') {
      selectedItems.forEach(open);
    } else if (key === 'Delete') {
      deleteFiles(selectedPaths, event.shiftKey);
    } else if (key === 'F2') {
      event.preventDefault();
      if (selectedItems.length === 1 && selectedItems[0].path !== null) setRenamingId(selectedItems[0].id);
    } else if (key === 'F3') {
      event.preventDefault();
      void useAppsStore.getState().launchApp('explorer.exe', { location: { kind: 'search' } } satisfies ExplorerLaunchArgs);
    } else if (key === 'F5') {
      event.preventDefault();
      refresh();
    } else if (key === 'Escape') {
      select([]);
    } else if (key.length === 1) {
      const order = readingOrder(items.map((item) => item.id), layout);
      const from = focusedId ? order.indexOf(focusedId) + 1 : 0;
      const labels = new Map(items.map((item) => [item.id, item.label.toLowerCase()]));
      const match = [...order.slice(from), ...order.slice(0, from)].find((id) => labels.get(id)?.startsWith(letter));
      if (match) select([match]);
    }
  };

  const menuPosition = menu ? { x: menu.x, y: menu.y, onClose: () => setMenu(null) } : null;

  const menuTarget = menu?.item?.id === RECYCLE_BIN_ID ? 'recycleBin' : menu?.item?.file ?? null;

  return (
    <>
      <div
        ref={areaRef}
        role="listbox"
        aria-label={t('places.desktop')}
        aria-multiselectable="true"
        tabIndex={0}
        className={styles.icons}
        data-drop-path={DESKTOP_PATH}
        onPointerDown={handlePointerDown}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        onKeyDown={handleKeyDown}
      >
        {settings.showIcons &&
          !isRefreshing &&
          size.width > 0 &&
          items.map((item) => {
            const isSelected = selection.includes(item.id);
            const offset = drag && isSelected ? drag : { dx: 0, dy: 0 };
            return (
              <DesktopIcon
                key={item.id}
                id={item.id}
                icon={item.icon}
                label={item.label}
                shortcut={item.shortcut}
                shared={item.file?.isShared}
                selected={isSelected}
                dragging={drag !== null && isSelected}
                cut={item.hidden || isCutPath(clipboard, item.path)}
                data-drop-path={item.dropPath}
                data-drop-trash={item.id === RECYCLE_BIN_ID ? '' : undefined}
                renaming={renamingId === item.id}
                onRename={rename}
                onRenameCancel={() => {
                  setRenamingId(null);
                  areaRef.current?.focus();
                }}
                style={{
                  position: 'absolute',
                  left: layout[item.id].col * CELL_WIDTH + offset.dx,
                  top: layout[item.id].row * CELL_HEIGHT + offset.dy,
                  zIndex: isSelected ? 2 : 1,
                }}
              />
            );
          })}
        {marquee && (
          <div
            className={styles.marquee}
            style={{
              left: marquee.left,
              top: marquee.top,
              width: marquee.right - marquee.left,
              height: marquee.bottom - marquee.top,
            }}
          />
        )}
      </div>

      {menu && menuPosition && !menu.item && (
        <DesktopContextMenu
          {...menuPosition}
          canPaste={clipboard !== null}
          autoArrange={settings.autoArrange}
          showIcons={settings.showIcons}
          onArrange={arrangeBy}
          onToggleAutoArrange={() => {
            setPositions((current) => ({ ...current, ...layout }));
            setSettings((current) => ({ ...current, autoArrange: !current.autoArrange }));
          }}
          onToggleIcons={() => setSettings((current) => ({ ...current, showIcons: !current.showIcons }))}
          onRefresh={refresh}
          onPaste={paste}
          onPasteShortcut={() => clipboard && showPasteError(createShortcuts(clipboard.paths, DESKTOP_PATH))}
          onUndo={undo}
          onCreate={(kind) => create(kind, menu.x, menu.y)}
        />
      )}
      {menu?.item && menuPosition && (
        <ContextMenu {...menuPosition}>
          <MenuItem label={t('desktop.menu.open')} primary onClick={() => selectedItems.forEach(open)} />
          {menu.item.id === RECYCLE_BIN_ID && (
            <MenuItem
              label={t('desktop.menu.emptyRecycleBin')}
              disabled={useFsStore.getState().trash.length === 0}
              onClick={askEmptyRecycleBin}
            />
          )}
          {menu.item.file && <ArchiveItem item={menu.item.file} />}
          {menu.item.file?.kind === 'file' && menu.item.file.path && <FileMenuItems path={menu.item.file.path} />}
          <MenuSeparator />
          {menuTarget && menuTarget !== 'recycleBin' && menuTarget.kind === 'folder' && menuTarget.path && canShare(menuTarget.path) && (
            <MenuItem label={t('Explorer:menu.file.share')} onClick={() => setProperties({ target: menuTarget, tab: 'sharing' })} />
          )}
          <SendToMenu paths={selectedPaths} onDone={showPasteError} />
          <MenuSeparator />
          <MenuItem
            label={t('desktop.menu.cut')}
            disabled={selectedPaths.length === 0}
            onClick={() => setClipboard('cut')}
          />
          <MenuItem
            label={t('desktop.menu.copy')}
            disabled={selectedPaths.length === 0}
            onClick={() => setClipboard('copy')}
          />
          <MenuSeparator />
          <MenuItem
            label={t('desktop.menu.createShortcut')}
            disabled={selectedPaths.length === 0}
            onClick={() => showPasteError(createShortcuts(selectedPaths, DESKTOP_PATH))}
          />
          <MenuItem
            label={t('desktop.menu.delete')}
            disabled={selectedPaths.length === 0}
            onClick={() => deleteFiles(selectedPaths)}
          />
          <MenuItem
            label={t('desktop.menu.rename')}
            disabled={menu.item.path === null}
            onClick={() => menu.item && setRenamingId(menu.item.id)}
          />
          <MenuSeparator />
          <MenuItem
            label={t('desktop.contextMenu.properties')}
            disabled={!menuTarget && menu.item.id !== 'my-computer'}
            onClick={() => {
              if (menu.item?.id === 'my-computer') void useAppsStore.getState().launchApp('sysdm.cpl');
              else setProperties(menuTarget && { target: menuTarget });
            }}
          />
        </ContextMenu>
      )}

      {properties && <PropertiesDialog {...properties} onClose={() => setProperties(null)} />}
      {message && (
        <MessageBox
          title={message.title}
          icon={message.icon}
          message={message.text}
          confirmLabel={t(message.onConfirm ? 'dialog.yes' : 'dialog.ok')}
          onConfirm={() => {
            setMessage(null);
            message.onConfirm?.();
          }}
          cancelLabel={message.onConfirm && t('dialog.no')}
          onCancel={() => setMessage(null)}
        />
      )}
    </>
  );
};
