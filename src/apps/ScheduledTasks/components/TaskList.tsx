import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react';
import styles from '@/apps/Explorer/components/content.module.scss';
import own from './scheduledTasks.module.scss';

import { findByPrefix, isArrowKey, neighbourBox } from '@/apps/Explorer/contentNavigation';
import { dragColumn, fittingWidth } from '@/apps/Explorer/components/columnResize';
import { IconLabel } from '@/components/atoms/IconLabel/IconLabel';
import { RenameInput } from '@/components/atoms/RenameInput/RenameInput';
import Clock16 from '@/assets/icons/mstask-clock-16.png';
import Clock32 from '@/assets/icons/mstask-clock-32.png';
import Off16 from '@/assets/icons/mstask-off-16.png';
import Off32 from '@/assets/icons/mstask-off-32.png';
import { Column, COLUMNS, NEW_TASK, TaskItem, View } from '../items';

const MARKS = { clock: { small: Clock16, large: Clock32 }, off: { small: Off16, large: Off32 } };
/** Largeurs des colonnes à l'ouverture. */
const WIDTHS: Record<Column, number> = { name: 180, schedule: 260, next: 150, last: 150, status: 110, result: 90, creator: 90 };
/** Attente avant de renommer : le temps d'un éventuel double-clic (ms). */
const SLOW_CLICK_MS = 500;
const TYPE_AHEAD_MS = 1000;

const ItemIcon: React.FC<{ item: TaskItem; size: 16 | 32 | 48 }> = ({ item, size }) => {
  const mark = item.mark && MARKS[item.mark];
  return (
    <span className={styles.iconWrap} style={{ width: size, height: size }}>
      <img src={item.icons[size]} width={size} height={size} alt="" draggable={false} />
      <span className={styles.iconSelOverlay} style={{ '--m': `url(${item.icons[size]})` } as React.CSSProperties} />
      {mark && <img src={size === 16 ? mark.small : mark.large} className={own.mark} alt="" draggable={false} />}
    </span>
  );
};

interface TaskListProps {
  items: TaskItem[];
  view: View;
  sort: Column;
  isReversed: boolean;
  selection: string[];
  /** Tâches coupées, estompées en attendant d'être collées. */
  cut: string[];
  renaming: string | null;
  onSort: (column: Column) => void;
  onSelect: (selection: string[]) => void;
  onOpen: (key: string) => void;
  onRename: (key: string, name: string) => void;
  onStartRename: (key: string | null) => void;
  onMenu: (x: number, y: number) => void;
}

/** Contenu de la fenêtre, dans l'une des cinq vues de l'Explorateur. */
export const TaskList: React.FC<TaskListProps> = (props) => {
  const { items, view, sort, isReversed, selection, cut, renaming, onSort, onSelect, onOpen, onRename, onStartRename, onMenu } = props;
  const { t } = useTranslation('ScheduledTasks');
  const innerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [widths, setWidths] = useState(WIDTHS);
  const [focused, setFocused] = useState<string | null>(null);
  /** Départ d'une plage, étendue avec Maj. */
  const anchor = useRef<string | null>(null);
  const typed = useRef({ text: '', time: 0 });
  const renameTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(renameTimer.current), []);
  useEffect(() => innerRef.current?.focus({ preventScroll: true }), []);

  // Une tâche créée ou collée est choisie d'office : le clavier repart d'elle.
  useEffect(() => {
    if (selection.length === 1) setFocused(selection[0]);
  }, [selection]);

  const keys = items.map(({ key }) => key);
  const choose = (key: string, { shiftKey, ctrlKey }: { shiftKey: boolean; ctrlKey: boolean }) => {
    if (shiftKey && anchor.current) {
      const [from, to] = [keys.indexOf(anchor.current), keys.indexOf(key)].sort((a, b) => a - b);
      onSelect(keys.slice(Math.max(0, from), to + 1));
      return;
    }
    anchor.current = key;
    if (ctrlKey) onSelect(selection.includes(key) ? selection.filter((other) => other !== key) : [...selection, key]);
    else onSelect([key]);
  };
  const keyAt = (target: EventTarget) => (target as Element).closest<HTMLElement>('[data-itemkey]')?.dataset.itemkey ?? null;

  const handlePointerDown = (event: React.PointerEvent) => {
    if (renaming || (event.target as Element).closest('thead')) return;
    window.clearTimeout(renameTimer.current);
    const hadFocus = document.activeElement === innerRef.current;
    innerRef.current?.focus({ preventScroll: true });
    const key = keyAt(event.target);
    setFocused(key);
    if (!key) {
      if (!event.ctrlKey) onSelect([]);
      return;
    }
    if (event.button !== 0) {
      if (!selection.includes(key)) choose(key, { shiftKey: false, ctrlKey: false });
      return;
    }
    const isAlone = selection.length === 1 && selection[0] === key;
    choose(key, event);
    // Second clic sur le nom d'une tâche choisie : elle se renomme.
    const isOnName = (event.target as Element).closest('[data-item-name]') !== null;
    if (hadFocus && isAlone && isOnName && key !== NEW_TASK && !event.ctrlKey && !event.shiftKey) {
      renameTimer.current = window.setTimeout(() => onStartRename(key), SLOW_CLICK_MS);
    }
  };

  const moveTo = (key: string | null | undefined, event: { shiftKey: boolean; ctrlKey: boolean }) => {
    if (!key) return;
    setFocused(key);
    if (!event.ctrlKey) choose(key, { shiftKey: event.shiftKey, ctrlKey: false });
    innerRef.current?.querySelector(`[data-itemkey="${key}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const handleKeyDown = (event: React.KeyboardEvent) => {
    window.clearTimeout(renameTimer.current);
    if (renaming || event.altKey || !innerRef.current) return;
    const current = keys.indexOf(focused ?? selection[0]);
    if (isArrowKey(event.key)) {
      const boxes = [...innerRef.current.querySelectorAll<HTMLElement>('[data-itemkey]')].map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return { key: element.dataset.itemkey ?? '', left, top, width, height };
      });
      moveTo(current === -1 ? keys[0] : neighbourBox(boxes, keys[current], event.key), event);
    } else if (event.key === 'Home' || event.key === 'End') {
      moveTo(event.key === 'Home' ? keys[0] : keys[keys.length - 1], event);
    } else if (event.key === ' ') {
      if (keys[current]) choose(keys[current], event);
    } else if (event.key === 'Enter') {
      if (selection.length === 1) onOpen(selection[0]);
    } else if (event.key.length === 1 && !event.ctrlKey) {
      const isContinuing = event.timeStamp - typed.current.time < TYPE_AHEAD_MS;
      typed.current = { text: (isContinuing ? typed.current.text : '') + event.key, time: event.timeStamp };
      moveTo(keys[findByPrefix(items.map(({ label }) => label), typed.current.text, current)], { shiftKey: false, ctrlKey: false });
    } else return;
    event.preventDefault();
  };

  const itemProps = (item: TaskItem, className: string) => ({
    'data-itemkey': item.key,
    role: 'option',
    'aria-selected': selection.includes(item.key),
    className: [className, selection.includes(item.key) ? styles.itemSelected : '', item.key === focused ? styles.itemFocused : '', cut.includes(item.key) ? styles.dimmed : ''].join(' '),
  });
  const label = (item: TaskItem, className = '') => {
    if (renaming === item.key) return <RenameInput itemKey={item.key} name={item.label} onCommit={onRename} onCancel={() => onStartRename(null)} />;
    if (view === 'icons' || view === 'thumbnails') {
      return <IconLabel width={72} isExpanded={selection.includes(item.key)} className={styles.name}>{item.label}</IconLabel>;
    }
    return <span data-item-name="" className={`${styles.name} ${className}`}>{item.label}</span>;
  };

  const content = () => {
    switch (view) {
      case 'details':
        return (
          <table ref={tableRef} className={styles.detailsTable} style={{ width: COLUMNS.reduce((sum, column) => sum + widths[column], 0) }}>
            <thead>
              <tr>
                {COLUMNS.map((column, index) => (
                  <th
                    key={column}
                    className={styles.th}
                    style={{ width: widths[column] }}
                    aria-sort={sort === column ? (isReversed ? 'descending' : 'ascending') : undefined}
                    onClick={() => onSort(column)}
                  >
                    <span className={styles.thLabel}>{t(`column.${column}`)}</span>
                    {sort === column && <span className={`${styles.sortArrow} ${isReversed ? styles.descending : ''}`} />}
                    <span
                      className={styles.columnEdge}
                      data-column-edge={column}
                      onClick={(event) => event.stopPropagation()}
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        if (event.button === 0) dragColumn(event, widths[column], (width) => setWidths((before) => ({ ...before, [column]: width })));
                      }}
                      onDoubleClick={(event) => {
                        event.stopPropagation();
                        if (tableRef.current) setWidths({ ...widths, [column]: fittingWidth(tableRef.current, index) });
                      }}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.key} {...itemProps(item, '')}>
                  {COLUMNS.map((column) => (
                    <td key={column} className={sort === column ? styles.sortedCell : undefined}>
                      {column === 'name' ? (
                        <>
                          <ItemIcon item={item} size={16} />
                          {label(item, styles.detailsName)}
                        </>
                      ) : (
                        item.cells[column]
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      case 'list':
        return (
          <div className={styles.listView}>
            {items.map((item) => (
              <div key={item.key} {...itemProps(item, styles.listItem)}>
                <ItemIcon item={item} size={16} />
                {label(item, styles.listLabel)}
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
                  {label(item, styles.tileName)}
                  <span className={styles.tileSecondary}>{item.cells.schedule}</span>
                </div>
              </div>
            ))}
          </div>
        );
      default: {
        const isThumbnail = view === 'thumbnails';
        return (
          <div className={isThumbnail ? styles.thumbGrid : styles.iconGrid}>
            {items.map((item) => (
              <div key={item.key} {...itemProps(item, isThumbnail ? styles.thumbItem : styles.iconItem)}>
                {isThumbnail ? <div className={styles.thumbFrame}><ItemIcon item={item} size={48} /></div> : <ItemIcon item={item} size={32} />}
                {label(item)}
              </div>
            ))}
          </div>
        );
      }
    }
  };

  return (
    <OverlayScrollbarsComponent className={`overlayscrollbars-react ${styles.contentScroll}`} options={{ scrollbars: { autoHide: 'never', clickScroll: true } }} defer>
      <div
        ref={innerRef}
        role="listbox"
        aria-multiselectable="true"
        aria-label={t('content')}
        tabIndex={0}
        className={styles.contentInner}
        onPointerDown={handlePointerDown}
        onDoubleClick={(event) => {
          window.clearTimeout(renameTimer.current);
          const key = keyAt(event.target);
          if (key && !renaming) onOpen(key);
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          if (!renaming && !(event.target as Element).closest('thead')) onMenu(event.clientX, event.clientY);
        }}
        onKeyDown={handleKeyDown}
      >
        {content()}
      </div>
    </OverlayScrollbarsComponent>
  );
};
