import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './storage.module.scss';

import { formatBytes } from '@/apps/Explorer/model';
import type { StorageNode, StoredItem } from '../inventory';

/** Une ligne de la liste : un dossier de l'arborescence, ou un élément. */
export interface StorageRow {
  id: string;
  name: string;
  icon: string;
  key: string;
  size: number;
  entries: number;
  node?: StorageNode;
  item?: StoredItem;
}

const COLUMNS = ['name', 'key', 'size', 'entries'] as const;
type Column = (typeof COLUMNS)[number];

interface ItemListProps {
  rows: StorageRow[];
  selected: string[];
  onSelect: (ids: string[]) => void;
  onOpen: (row: StorageRow) => void;
  onMenu: (event: React.MouseEvent) => void;
}

/** Liste détaillée : colonnes triables, sélection multiple à la souris et au clavier. */
export const ItemList: React.FC<ItemListProps> = ({ rows, selected, onSelect, onOpen, onMenu }) => {
  const { t, i18n } = useTranslation('StorageManager');
  const [sort, setSort] = useState<{ column: Column; isDescending: boolean }>({ column: 'name', isDescending: false });
  /** Départ d'une sélection étendue par Maj, et dernière ligne atteinte. */
  const anchor = useRef<string | null>(null);
  const focused = useRef<string | null>(null);
  const body = useRef<HTMLTableSectionElement>(null);

  const compare = (a: StorageRow, b: StorageRow): number => {
    const [left, right] = [a[sort.column], b[sort.column]];
    if (typeof left === 'number') return left - (right as number);
    return left.localeCompare(right as string, i18n.language, { numeric: true, sensitivity: 'base' });
  };
  // Les dossiers viennent toujours avant les éléments.
  const sorted = [...rows].sort((a, b) => Number(!a.node) - Number(!b.node) || compare(a, b) * (sort.isDescending ? -1 : 1));
  const ids = sorted.map(({ id }) => id);

  const pick = (id: string, { extends: isExtended = false, toggles = false }) => {
    focused.current = id;
    const start = anchor.current === null ? -1 : ids.indexOf(anchor.current);
    if (isExtended && start >= 0) {
      const end = ids.indexOf(id);
      onSelect(ids.slice(Math.min(start, end), Math.max(start, end) + 1));
      return;
    }
    anchor.current = id;
    if (!toggles) onSelect([id]);
    else onSelect(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const isAll = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a';
    const index = focused.current === null ? -1 : ids.indexOf(focused.current);
    const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: ids.length - 1 }[event.key];
    const row = sorted.find(({ id }) => selected.length === 1 && id === selected[0]);
    if (isAll) onSelect(ids);
    else if (event.key === 'Enter' && row) onOpen(row);
    else if (target !== undefined && ids.length > 0) {
      const next = Math.max(0, Math.min(ids.length - 1, target));
      pick(ids[next], { extends: event.shiftKey });
      body.current?.children[next]?.scrollIntoView({ block: 'nearest' });
    } else return;
    event.preventDefault();
  };

  return (
    <div className={styles.list} tabIndex={0} onKeyDown={handleKeyDown} onMouseDown={() => onSelect([])} onContextMenu={onMenu}>
      <table>
        <thead>
          <tr onMouseDown={(event) => event.stopPropagation()}>
            {COLUMNS.map((column) => {
              const isSorted = sort.column === column;
              return (
                <th
                  key={column}
                  data-column={column}
                  aria-sort={isSorted ? (sort.isDescending ? 'descending' : 'ascending') : undefined}
                  onClick={() => setSort({ column, isDescending: isSorted && !sort.isDescending })}
                >
                  {t(`column.${column}`)}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody ref={body}>
          {sorted.map((row) => (
            <tr
              key={row.id}
              aria-selected={selected.includes(row.id)}
              onMouseDown={(event) => {
                event.stopPropagation();
                // Le clic droit garde une sélection dont la ligne fait partie.
                if (event.button === 2 && selected.includes(row.id)) return;
                pick(row.id, { extends: event.shiftKey, toggles: event.ctrlKey || event.metaKey });
              }}
              onDoubleClick={() => onOpen(row)}
            >
              <td data-column="name" title={row.name}>
                <img src={row.icon} alt="" />
                {row.name}
              </td>
              <td data-column="key" title={row.key}>{row.key}</td>
              <td data-column="size">{formatBytes(row.size)}</td>
              <td data-column="entries">{row.entries.toLocaleString(i18n.language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className={styles.empty}>{t('empty')}</p>}
    </div>
  );
};
