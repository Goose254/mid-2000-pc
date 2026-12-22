import React, { useEffect, useRef } from 'react';
import styles from './performance.module.scss';

interface ListBoxProps {
  label: string;
  items: { id: string; label: React.ReactNode }[];
  selected: string[];
  onSelect: (ids: string[]) => void;
  onOpen?: () => void;
  isMultiple?: boolean;
  disabled?: boolean;
}

/** Liste d'une boîte de dialogue ; `Ctrl` et `Maj` y choisissent plusieurs lignes si elle l'autorise. */
export const ListBox: React.FC<ListBoxProps> = ({ label, items, selected, onSelect, onOpen, isMultiple, disabled }) => {
  const listRef = useRef<HTMLUListElement>(null);
  /** Départ et bout de la sélection étendue. */
  const anchor = useRef(0);
  const cursor = useRef(0);

  // Ce qui vient d'être ajouté se voit.
  const last = selected[selected.length - 1];
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [last]);

  const pick = (index: number, extends_: boolean, adds: boolean) => {
    cursor.current = index;
    const { id } = items[index];
    if (isMultiple && extends_) {
      const [from, to] = [anchor.current, index].sort((a, b) => a - b);
      onSelect(items.slice(from, to + 1).map((item) => item.id));
      return;
    }
    anchor.current = index;
    if (isMultiple && adds) onSelect(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
    else onSelect([id]);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const current = Math.max(0, selected.length === 1 ? items.findIndex(({ id }) => id === selected[0]) : cursor.current);
    const target = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 }[event.key];
    if (target === undefined || items.length === 0 || disabled) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(items.length - 1, target));
    pick(index, event.shiftKey, false);
    listRef.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <ul ref={listRef} role="listbox" aria-label={label} aria-multiselectable={isMultiple} aria-disabled={disabled} tabIndex={disabled ? -1 : 0} className={styles.listBox} onKeyDown={handleKeyDown}>
      {items.map(({ id, label: name }, index) => (
        <li key={id} role="option" aria-selected={selected.includes(id)} onMouseDown={(event) => !disabled && pick(index, event.shiftKey, event.ctrlKey)} onDoubleClick={() => !disabled && onOpen?.()}>
          {name}
        </li>
      ))}
    </ul>
  );
};
