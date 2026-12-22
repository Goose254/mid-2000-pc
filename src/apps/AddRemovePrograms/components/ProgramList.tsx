import React, { useRef } from 'react';
import styles from './addRemove.module.scss';

export interface ListedProgram {
  id: string;
  name: string;
  icon: string;
  /** Colonnes de droite : la première est toujours visible, les autres une fois le programme choisi. */
  facts: { label: string; value: string; onClick?: () => void }[];
  /** Sous le nom d'un programme choisi. */
  detail?: React.ReactNode;
  hint?: string;
  action?: React.ReactNode;
}

interface ProgramListProps {
  label: string;
  programs: ListedProgram[];
  selected: string | null;
  onSelect: (id: string) => void;
  empty: string;
}

/** Liste de programmes : celui qu'on choisit s'agrandit et montre ses boutons. */
export const ProgramList: React.FC<ProgramListProps> = ({ label, programs, selected, onSelect, empty }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const move = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const current = programs.findIndex(({ id }) => id === selected);
    const target = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: programs.length - 1 }[event.key];
    const program = target === undefined ? undefined : programs[Math.max(0, Math.min(programs.length - 1, target))];
    if (!program) return;
    event.preventDefault();
    onSelect(program.id);
    requestAnimationFrame(() => listRef.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }));
  };
  return (
    <div ref={listRef} className={styles.list} role="list" aria-label={label} tabIndex={0} onKeyDown={move}>
      {programs.length === 0 && <div className={styles.empty}>{empty}</div>}
      {programs.map(({ id, name, icon, facts, detail, hint, action }) => {
        const isSelected = id === selected;
        return (
          <div key={id} role="listitem" aria-current={isSelected || undefined} className={styles.program} onClick={() => onSelect(id)}>
            <img src={icon} alt="" />
            <div>
              <span className={styles.name}>{name}</span>
              {isSelected && detail && <p>{detail}</p>}
              {isSelected && hint && <p>{hint}</p>}
            </div>
            <div className={styles.facts}>
              {(isSelected ? facts : facts.slice(0, 1)).map((fact) => (
                <React.Fragment key={fact.label}>
                  <span>{fact.label}</span>
                  {isSelected && fact.onClick ? <button type="button" onClick={fact.onClick}>{fact.value}</button> : <span>{fact.value}</span>}
                </React.Fragment>
              ))}
              {isSelected && action && <div className={styles.action}>{action}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};
