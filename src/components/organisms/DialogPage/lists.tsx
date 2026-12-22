import React, { useRef } from 'react';
import styles from './DialogPage.module.scss';

import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';

/** Rangée visée par une touche de déplacement, ou `undefined`. */
const targetOf = (key: string, current: number, count: number): number | undefined => {
  const target = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: count - 1 }[key];
  return target === undefined || count === 0 ? undefined : Math.max(0, Math.min(count - 1, target));
};

export interface CheckItem {
  id: string;
  label: string;
  icon?: string;
  isChecked: boolean;
}

interface CheckListProps {
  label: string;
  items: CheckItem[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  onToggle: (id: string, isChecked: boolean) => void;
  disabled?: boolean;
}

/** Liste à cases : cliquer sur un nom le choisit, seule la case le coche. */
export const CheckList: React.FC<CheckListProps> = ({ label, items, selected, onSelect, onToggle, disabled }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const focus = (index: number) => listRef.current?.querySelectorAll('input')[index]?.focus();
  return (
    <div
      ref={listRef}
      role="group"
      aria-label={label}
      className={styles.list}
      onKeyDown={(event) => {
        const target = targetOf(event.key, items.findIndex(({ id }) => id === selected), items.length);
        if (target === undefined) return;
        event.preventDefault();
        focus(target);
      }}
    >
      {items.map(({ id, label: name, icon, isChecked }, index) => (
        <div key={id} className={styles.checkRow} data-selected={id === selected || undefined} onClick={() => onSelect?.(id)}>
          <Checkbox
            aria-label={name}
            disabled={disabled}
            checked={isChecked}
            onFocus={() => onSelect?.(id)}
            onChange={({ target }) => onToggle(id, target.checked)}
          />
          {icon && <img src={icon} alt="" />}
          <span onClick={() => focus(index)}>{name}</span>
        </div>
      ))}
    </div>
  );
};

export interface ListRow {
  id: string;
  icon?: string;
  cells: React.ReactNode[];
}

interface DetailsListProps {
  label: string;
  /** Titres et largeurs des colonnes ; sans titre, la liste n'a pas d'en-tête. */
  columns: { label?: string; width?: number }[];
  rows: ListRow[];
  selected: string | null;
  onSelect: (id: string) => void;
  onOpen?: (id: string) => void;
}

/** Liste à colonnes d'une boîte de dialogue, dont on choisit une rangée. */
export const DetailsList: React.FC<DetailsListProps> = ({ label, columns, rows, selected, onSelect, onOpen }) => {
  const listRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={listRef}
      tabIndex={0}
      className={styles.list}
      onKeyDown={(event) => {
        const target = targetOf(event.key, rows.findIndex(({ id }) => id === selected), rows.length);
        if (target === undefined) return;
        event.preventDefault();
        onSelect(rows[target].id);
        listRef.current?.querySelectorAll('tbody tr')[target]?.scrollIntoView({ block: 'nearest' });
      }}
    >
      <table aria-label={label}>
        <colgroup>
          {columns.map(({ width }, index) => (
            <col key={index} style={{ width }} />
          ))}
        </colgroup>
        {columns.some((column) => column.label) && (
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={index}>{column.label}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map(({ id, icon, cells }) => (
            <tr key={id} aria-selected={id === selected} onClick={() => onSelect(id)} onDoubleClick={() => onOpen?.(id)}>
              {cells.map((cell, index) => (
                <td key={index}>
                  <span>
                    {index === 0 && icon && <img src={icon} alt="" />}
                    {cell}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
