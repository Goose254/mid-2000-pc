import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react';
import styles from './content.module.scss';

import { fileKind } from '@/common/fs';
import { imageSource } from '@/common/wallpapers';
import { isCutPath } from '@/common/stores/fileClipboardStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { IconLabel } from '@/components/atoms/IconLabel/IconLabel';
import { RenameInput } from '@/components/atoms/RenameInput/RenameInput';
import { startFileDrag } from '@/components/organisms/FileDrag/startFileDrag';
import ShareHand from '@/assets/icons/share-overlay.svg';
import ShortcutArrow from '@/assets/icons/shortcut-overlay.svg';

import { findByPrefix, isArrowKey, ItemBox, neighbourBox } from '../contentNavigation';
import { canRename, columnLabelKey, columnsFor, columnText, ExplorerItem, renameText, SortKey } from '../items';
import { IconSize, isArchive, pickIcon, ViewMode } from '../model';
import { FolderPreview } from './FolderPreview';
import { folderPictures } from '@/apps/Explorer/folderPictures';
import { useExplorer } from '../useExplorer';
import { ColumnWidths, dragColumn, fittingWidth, measureColumns } from './columnResize';

/** Délai de survol qui sélectionne, quand un simple clic ouvre (ms). */
const HOVER_SELECT_MS = 350;
/** Attente avant de renommer : le temps d'un éventuel double-clic (ms). */
const SLOW_CLICK_MS = 500;
/** Pause qui sépare deux recherches au clavier (ms). */
const TYPE_AHEAD_MS = 1000;

// ---------------------------------------------------------------------------
// Un élément
// ---------------------------------------------------------------------------

/** Icône, teintée de bleu quand l'élément est sélectionné (calque masqué par l'icône). */
const ItemIcon: React.FC<{ item: ExplorerItem; size: IconSize }> = ({ item, size }) => {
  const src = pickIcon(item.icons, size);
  return (
    <span className={styles.iconWrap} style={{ width: size, height: size }}>
      <img src={src} width={size} height={size} alt="" draggable={false} />
      <span className={styles.iconSelOverlay} style={{ '--m': `url(${src})` } as React.CSSProperties} />
      {item.isShared && <img src={ShareHand} width={size} height={size} className={styles.mark} alt="" draggable={false} />}
      {item.shortcut && <img src={ShortcutArrow} width={size} height={size} className={styles.mark} alt="" draggable={false} />}
      {item.isDefault && <span className={styles.defaultMark} />}
    </span>
  );
};

/** Libellé d'un élément : bascule en champ d'édition pendant le renommage. */
const ItemLabel: React.FC<{ item: ExplorerItem; className?: string; isBelow?: boolean }> = ({ item, className = '', isBelow = false }) => {
  const { state, isSelected, commitRename, cancelRename } = useExplorer();
  if (state.renaming === item.key) {
    return <RenameInput itemKey={item.key} name={renameText(item)} onCommit={commitRename} onCancel={cancelRename} />;
  }
  if (isBelow) {
    return (
      <IconLabel width={72} isExpanded={isSelected(item.key)} className={styles.name}>
        {item.label}
      </IconLabel>
    );
  }
  return <span data-item-name="" className={`${styles.name} ${className}`}>{item.label}</span>;
};

/** Élément cerné de pointillés : celui que le clavier a atteint, `null` après un clic. */
const KeyboardFocus = createContext<string | null>(null);

/** Attributs communs à un élément, quelle que soit la vue. */
const useItemProps = () => {
  const { isSelected, clipboard } = useExplorer();
  const keyboardFocus = useContext(KeyboardFocus);
  return (item: ExplorerItem, className: string) => ({
    'data-itemkey': item.key,
    'data-drop-path': item.navigateTo?.kind === 'folder' ? item.navigateTo.path : item.drive && `${item.drive.id}:\\`,
    role: 'option',
    'aria-selected': isSelected(item.key),
    className: [
      className,
      isSelected(item.key) ? styles.itemSelected : '',
      item.key === keyboardFocus ? styles.itemFocused : '',
      item.hidden || item.isPending || isCutPath(clipboard, item.path) ? styles.dimmed : '',
    ].join(' '),
  });
};

// ---------------------------------------------------------------------------
// Vues
// ---------------------------------------------------------------------------

const COLUMN_CLASSES: Record<SortKey, string> = {
  name: styles.colName,
  origin: styles.colOrigin,
  type: styles.colType,
  modifiedAt: styles.colDate,
  size: styles.colSize,
  totalBytes: styles.colSize,
  freeBytes: styles.colSize,
  comment: styles.colOrigin,
};

const DetailsView: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { items, groups, state, dispatch } = useExplorer();
  const itemProps = useItemProps();
  const columns = columnsFor(state.location);
  const tableRef = useRef<HTMLTableElement>(null);
  const [widths, setWidths] = useState<ColumnWidths>({});
  // Tant qu'aucune n'a été tirée, les colonnes se partagent la largeur.
  const isResized = columns.every((column) => widths[column] !== undefined);
  const total = columns.reduce((sum, column) => sum + (widths[column] ?? 0), 0);

  const startResize = (event: React.PointerEvent, column: SortKey) => {
    if (event.button !== 0 || !tableRef.current) return;
    event.stopPropagation();
    const measured = measureColumns(tableRef.current, columns);
    setWidths(measured);
    dragColumn(event, measured[column] ?? 0, (width) => setWidths((current) => ({ ...current, [column]: width })));
  };
  const fitColumn = (column: SortKey) => {
    if (!tableRef.current) return;
    const measured = measureColumns(tableRef.current, columns);
    setWidths({ ...measured, [column]: fittingWidth(tableRef.current, columns.indexOf(column)) });
  };

  return (
    <table ref={tableRef} className={styles.detailsTable} style={isResized ? { width: total } : undefined}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={column}
              className={`${styles.th} ${COLUMN_CLASSES[column]}`}
              aria-sort={state.sortKey === column ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
              style={isResized ? { width: widths[column] } : undefined}
              onClick={() => dispatch({ type: 'setSort', key: column })}
            >
              <span className={styles.thLabel}>{t(columnLabelKey(column, state.location))}</span>
              {state.sortKey === column && (
                <span className={`${styles.sortArrow} ${state.sortDir === 'asc' ? '' : styles.descending}`} />
              )}
              <span
                className={styles.columnEdge}
                data-column-edge={column}
                onPointerDown={(event) => startResize(event, column)}
                onClick={(event) => event.stopPropagation()}
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  fitColumn(column);
                }}
              />
            </th>
          ))}
        </tr>
      </thead>
      {(groups ?? [{ title: '', items }]).map((group) => (
        <tbody key={group.title}>
          {group.title && group.items.length > 0 && (
            <tr>
              <td colSpan={columns.length} className={styles.groupCell}>
                <div className={styles.groupTitle}>{group.title}</div>
              </td>
            </tr>
          )}
          {group.items.map((item) => (
            <tr key={item.key} {...itemProps(item, '')}>
              {columns.map((column) => (
                <td key={column} className={`${COLUMN_CLASSES[column]} ${state.sortKey === column ? styles.sortedCell : ''}`}>
                  {column === 'name' ? (
                    <>
                      <ItemIcon item={item} size={16} />
                      <ItemLabel item={item} className={styles.detailsName} />
                    </>
                  ) : (
                    columnText(item, column)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
};

/** Miniature d'une image, ou icône de tout autre élément. */
const Thumbnail: React.FC<{ item: ExplorerItem }> = ({ item }) => {
  const source = item.kind === 'file' && item.path && fileKind(item.path) === 'image' ? imageSource(item.path) : null;
  if (source) return <img src={source} alt="" className={styles.thumbImage} draggable={false} />;
  const pictures = item.kind === 'folder' && item.path && !isArchive(item.path) ? folderPictures(item.path) : [];
  if (pictures.length === 0) return <ItemIcon item={item} size={48} />;
  return <FolderPreview pictures={pictures} />;
};

/** Éléments côte à côte, dans la présentation d'une vue. */
const ItemCells: React.FC<{ items: ExplorerItem[]; mode: Exclude<ViewMode, 'details'> }> = ({ items, mode }) => {
  const itemProps = useItemProps();
  switch (mode) {
    case 'list':
      return (
        <div className={styles.listView}>
          {items.map((item) => (
            <div key={item.key} {...itemProps(item, styles.listItem)}>
              <ItemIcon item={item} size={16} />
              <ItemLabel item={item} className={styles.listLabel} />
            </div>
          ))}
        </div>
      );
    case 'icons':
      return (
        <div className={styles.iconGrid}>
          {items.map((item) => (
            <div key={item.key} {...itemProps(item, styles.iconItem)}>
              <ItemIcon item={item} size={32} />
              <ItemLabel item={item} isBelow />
            </div>
          ))}
        </div>
      );
    case 'thumbnails':
      return (
        <div className={styles.thumbGrid}>
          {items.map((item) => (
            <div key={item.key} {...itemProps(item, styles.thumbItem)}>
              <div className={styles.thumbFrame}>
                <Thumbnail item={item} />
              </div>
              <ItemLabel item={item} isBelow />
            </div>
          ))}
        </div>
      );
    case 'tiles':
      return (
        <div className={styles.tileGrid}>
          {items.map((item) => (
            <div key={item.key} {...itemProps(item, styles.tileItem)}>
              <ItemIcon item={item} size={48} />
              <div className={styles.tileText}>
                <ItemLabel item={item} className={styles.tileName} />
                {(item.secondary ?? item.typeLabel)
                  .split('\n')
                  .filter(Boolean)
                  .map((line) => (
                    <span key={line} className={styles.tileSecondary}>
                      {line}
                    </span>
                  ))}
                {item.kind === 'file' && <span className={styles.tileSecondary}>{columnText(item, 'size')}</span>}
              </div>
            </div>
          ))}
        </div>
      );
  }
};

const Items: React.FC = () => {
  const { items, groups, state } = useExplorer();
  const mode = state.viewMode;
  if (mode === 'details') return <DetailsView />;
  // La vue Liste n'a pas de groupes sous XP.
  if (!groups || mode === 'list') return <ItemCells items={items} mode={mode} />;
  return (
    <div className={styles.groupsWrap}>
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <section key={group.title} className={styles.group}>
            <h3 className={styles.groupTitle}>{group.title}</h3>
            <ItemCells items={group.items} mode={mode} />
          </section>
        ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Zone de contenu : souris, doigt et clavier
// ---------------------------------------------------------------------------

interface Marquee {
  left: number;
  top: number;
  width: number;
  height: number;
}

const itemElements = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('[data-itemkey]')];

const keyAt = (target: EventTarget): string | null =>
  (target as Element).closest<HTMLElement>('[data-itemkey]')?.dataset.itemkey ?? null;

export const ContentView: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const explorer = useExplorer();
  const { windowId, items, state, dispatch, options, isSelected, clickSelect, select, open } = explorer;
  const innerRef = useRef<HTMLDivElement>(null);
  const [marquee, setMarquee] = useState<Marquee | null>(null);
  /** Élément atteint par le clavier : l'extrémité mobile d'une plage. */
  const focusedKey = useRef<string | null>(null);
  const [keyboardFocus, setKeyboardFocus] = useState<string | null>(null);
  const typeAhead = useRef({ text: '', time: 0 });
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();
  /** Second clic sur le nom d'un élément déjà sélectionné : il se renomme, sauf double-clic. */
  const renameTimer = useRef<ReturnType<typeof setTimeout>>();

  // Une fenêtre qui s'ouvre, ou change de dossier, répond tout de suite au clavier.
  useEffect(() => {
    focusedKey.current = null;
    setKeyboardFocus(null);
    const isActive = useWindowsStore.getState().windows.find((window) => window.id === windowId)?.isActive;
    const isTyping = document.activeElement?.closest('[data-popup]');
    if (isActive && !isTyping) innerRef.current?.focus({ preventScroll: true });
  }, [windowId, state.location]);
  useEffect(
    () => () => {
      clearTimeout(hoverTimer.current);
      clearTimeout(renameTimer.current);
    },
    []
  );

  const itemOf = (key: string | null): ExplorerItem | undefined => items.find((item) => item.key === key);

  const startMarquee = (event: React.PointerEvent) => {
    const inner = innerRef.current;
    if (!inner) return;
    const kept = event.ctrlKey ? state.selection : [];
    if (!event.ctrlKey) select([]);
    const box = inner.getBoundingClientRect();
    const start = { x: event.clientX - box.left, y: event.clientY - box.top };

    const handleMove = (move: PointerEvent) => {
      // Relatif au contenu : la zone peut défiler pendant le geste.
      const now = inner.getBoundingClientRect();
      const x = Math.max(0, Math.min(now.width, move.clientX - now.left));
      const y = Math.max(0, Math.min(now.height, move.clientY - now.top));
      const area = {
        left: Math.min(start.x, x),
        top: Math.min(start.y, y),
        width: Math.abs(x - start.x),
        height: Math.abs(y - start.y),
      };
      setMarquee(area);
      const touched = itemElements(inner).filter((element) => {
        const rect = element.getBoundingClientRect();
        const left = rect.left - now.left;
        const top = rect.top - now.top;
        return (
          left < area.left + area.width &&
          left + rect.width > area.left &&
          top < area.top + area.height &&
          top + rect.height > area.top
        );
      });
      select([...new Set([...kept, ...touched.map((element) => element.dataset.itemkey ?? '')])]);
    };
    const stop = () => {
      setMarquee(null);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };

  const handlePointerDown = (event: React.PointerEvent) => {
    if (state.renaming || (event.target as Element).closest('thead')) return;
    clearTimeout(hoverTimer.current);
    clearTimeout(renameTimer.current);
    setKeyboardFocus(null);
    const hadFocus = document.activeElement === innerRef.current;
    innerRef.current?.focus({ preventScroll: true });
    const item = itemOf(keyAt(event.target));

    // Au doigt, on fait défiler ; un simple appui ouvre (voir `handleClick`).
    if (event.pointerType === 'touch') return;
    if (!item) {
      if (event.button === 0) startMarquee(event);
      else select([]);
      return;
    }

    focusedKey.current = item.key;
    const hasModifier = event.ctrlKey || event.shiftKey || event.metaKey;
    const wasSelected = isSelected(item.key);
    if (event.button !== 0) {
      if (!wasSelected) select([item.key]);
      const paths = (wasSelected ? explorer.selectedItems : [item]).flatMap((candidate) => (candidate.kind !== 'drive' && candidate.path) || []);
      if (event.button === 2 && paths.length > 0) startFileDrag({ event, icon: item.icon, paths, onDrop: explorer.dropFiles.bind(null, paths), onDone: explorer.showTransferError });
      return;
    }
    if (hasModifier || !wasSelected) clickSelect(item.key, event);
    if (hasModifier) return;

    const dragged = wasSelected ? explorer.selectedItems : [item];
    const paths = dragged.flatMap((candidate) => (candidate.kind !== 'drive' && candidate.path) || []);
    const isOnName = (event.target as Element).closest('[data-item-name]') !== null;
    const isRenaming = isOnName && hadFocus && wasSelected && dragged.length === 1 && canRename(item) && !options.singleClick;
    const onClick = () => {
      select([item.key]);
      if (isRenaming) renameTimer.current = setTimeout(() => explorer.beginRename(item.key), SLOW_CLICK_MS);
    };
    if (paths.length === 0) {
      if (wasSelected) onClick();
      return;
    }
    startFileDrag({
      event,
      icon: item.icon,
      onClick,
      paths,
      onDrop: explorer.dropFiles.bind(null, paths),
      onDone: explorer.showTransferError,
    });
  };

  const handleClick = (event: React.MouseEvent) => {
    const item = itemOf(keyAt(event.target));
    if (!item || state.renaming || event.ctrlKey || event.shiftKey || event.metaKey) return;
    const isTouch = (event.nativeEvent as PointerEvent).pointerType === 'touch';
    if (isTouch) select([item.key]);
    if (isTouch || options.singleClick) open(item);
  };

  const handleDoubleClick = (event: React.MouseEvent) => {
    clearTimeout(renameTimer.current);
    const item = itemOf(keyAt(event.target));
    if (item && !state.renaming && !options.singleClick) open(item);
  };

  const handlePointerOver = (event: React.PointerEvent) => {
    if (!options.singleClick || event.pointerType !== 'mouse' || event.buttons !== 0) return;
    const key = keyAt(event.target);
    clearTimeout(hoverTimer.current);
    if (key && !isSelected(key)) hoverTimer.current = setTimeout(() => select([key]), HOVER_SELECT_MS);
  };

  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    if (state.renaming || (event.target as Element).closest('thead')) return;
    const target = itemOf(keyAt(event.target)) ?? null;
    if (target && !isSelected(target.key)) select([target.key]);
    explorer.setContextMenu({ x: event.clientX, y: event.clientY, target });
  };

  /** Va à un élément au clavier ; Maj étend la sélection depuis son point de départ, Ctrl la laisse telle quelle. */
  const moveTo = (key: string | null | undefined, { shiftKey, ctrlKey }: { shiftKey: boolean; ctrlKey: boolean }) => {
    if (!key) return;
    focusedKey.current = key;
    setKeyboardFocus(key);
    if (!ctrlKey) clickSelect(key, { shiftKey, ctrlKey: false, metaKey: false });
    const element = innerRef.current && itemElements(innerRef.current).find((item) => item.dataset.itemkey === key);
    element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const handleShortcut = (event: React.KeyboardEvent): boolean => {
    const letter = event.key.toLowerCase();
    if (event.altKey) {
      if (event.key === 'ArrowLeft') dispatch({ type: 'travel', steps: -1 });
      else if (event.key === 'ArrowRight') dispatch({ type: 'travel', steps: 1 });
      else if (event.key === 'Enter') explorer.setDialog({ kind: 'properties', item: explorer.selectedItems[0] ?? null });
      else return false;
      return true;
    }
    if (event.ctrlKey || event.metaKey) {
      const actions: Record<string, () => void> = {
        a: () => select(items.map((item) => item.key)),
        c: () => explorer.setClipboard('copy'),
        x: () => explorer.setClipboard('cut'),
        v: explorer.paste,
        z: explorer.undo,
      };
      actions[letter]?.();
      return letter in actions;
    }
    switch (event.key) {
      case 'Enter':
        explorer.openSelection();
        return true;
      case 'F2':
        if (state.selection.length === 1) explorer.beginRename(state.selection[0]);
        return true;
      case 'F5':
        explorer.refresh();
        return true;
      case 'Delete':
        explorer.deleteSelection(event.shiftKey);
        return true;
      case 'Backspace':
        if (explorer.parent) explorer.navigate(explorer.parent);
        return true;
      case 'Escape':
        select([]);
        return true;
      default:
        return false;
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    clearTimeout(renameTimer.current);
    const inner = innerRef.current;
    if (state.renaming || !inner) return;
    if (handleShortcut(event)) {
      event.preventDefault();
      return;
    }
    if (items.length === 0 || event.altKey || event.metaKey) return;

    const current = items.findIndex((item) => item.key === (focusedKey.current ?? state.selection[0]));
    if (isArrowKey(event.key)) {
      event.preventDefault();
      const boxes: ItemBox[] = itemElements(inner).map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return { key: element.dataset.itemkey ?? '', left, top, width, height };
      });
      const next = current === -1 ? items[0].key : neighbourBox(boxes, items[current].key, event.key);
      moveTo(next, event);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      moveTo(items[event.key === 'Home' ? 0 : items.length - 1].key, event);
    } else if (event.key === ' ') {
      // Espace choisit l'élément atteint ; avec Ctrl, il l'ajoute ou le retire.
      event.preventDefault();
      const key = items[current]?.key;
      if (!key) return;
      setKeyboardFocus(key);
      if (event.ctrlKey || !isSelected(key)) clickSelect(key, event);
    } else if (event.key.length === 1 && !event.ctrlKey) {
      const isContinuing = event.timeStamp - typeAhead.current.time < TYPE_AHEAD_MS;
      typeAhead.current = {
        text: (isContinuing ? typeAhead.current.text : '') + event.key,
        time: event.timeStamp,
      };
      const match = findByPrefix(items.map((item) => item.label), typeAhead.current.text, current);
      moveTo(items[match]?.key, { shiftKey: false, ctrlKey: false });
    }
  };

  const { location } = state;
  const isAwaitingSearch = location.kind === 'search' && !location.query;
  return (
    <OverlayScrollbarsComponent
      className={`overlayscrollbars-react ${styles.contentScroll} ${isAwaitingSearch ? styles.searchWatermark : ''}`}
      options={{ scrollbars: { autoHide: 'never', clickScroll: true } }}
      defer
    >
      <div
        ref={innerRef}
        role="listbox"
        aria-multiselectable="true"
        aria-label={t('content')}
        tabIndex={0}
        className={`${styles.contentInner} ${options.singleClick ? styles.singleClick : ''}`}
        data-drop-path={location.kind === 'folder' ? location.path : undefined}
        data-drop-trash={location.kind === 'trash' ? '' : undefined}
        onPointerDown={handlePointerDown}
        onPointerOver={handlePointerOver}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        onKeyDown={handleKeyDown}
      >
        {!explorer.isRefreshing && (
          <KeyboardFocus.Provider value={keyboardFocus}>
            <Items />
          </KeyboardFocus.Provider>
        )}
        {isAwaitingSearch && <p className={styles.searchHint}>{t('search.hint')}</p>}
        {marquee && <div className={styles.marquee} style={marquee} />}
      </div>
    </OverlayScrollbarsComponent>
  );
};
