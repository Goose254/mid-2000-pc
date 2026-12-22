import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { findTyped, moveByKey, readOptions } from './options';
import type { SelectOption } from './options';
import styles from './Select.module.scss';

interface SelectProps {
  className?: string;
  style?: React.CSSProperties;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  /** Nombre de rangées : la liste reste alors ouverte dans la boîte. */
  size?: number;
  'aria-label'?: string;
  onChange?: (event: { target: { value: string } }) => void;
  /** Des `<option>`, comme pour une liste du navigateur. */
  children?: React.ReactNode;
}

/** Une liste ouverte montre au plus trente entrées. */
const MAX_VISIBLE = 30;

const OptionContent: React.FC<{ option: SelectOption }> = ({ option }) => (
  <>
    {option.icon && <img src={option.icon} alt="" />}
    {option.swatch && <i style={{ background: option.swatch }} />}
    <span>{option.label || '\u00a0'}</span>
  </>
);

/** Recherche au clavier : les lettres tapées de suite forment un mot. */
const useTyping = () => {
  const typed = useRef({ text: '', at: 0 });
  return (key: string): string => {
    const now = Date.now();
    typed.current = { text: now - typed.current.at < 1000 ? typed.current.text + key : key, at: now };
    return typed.current.text;
  };
};

/** Le nom de la liste est celui de l'étiquette qui l'entoure. */
const useLabelledBy = (ref: React.RefObject<HTMLElement | null>, label?: string) => {
  const id = useId();
  useLayoutEffect(() => {
    const field = ref.current;
    const owner = label === undefined ? field?.closest('label') : null;
    if (!field || !owner) return;
    if (!owner.id) owner.id = id;
    field.setAttribute('aria-labelledby', owner.id);
  }, [ref, id, label]);
};

interface ListProps {
  id: string;
  options: SelectOption[];
  active: number;
  onHover?: (index: number) => void;
  onPick: (index: number) => void;
}

const Options: React.FC<ListProps> = ({ id, options, active, onHover, onPick }) => (
  <>
    {options.map((option, index) => (
      <div
        key={`${option.value}-${index}`}
        id={`${id}-${index}`}
        role="option"
        aria-selected={index === active}
        className={styles.option}
        style={option.depth > 0 ? { paddingLeft: 2 + option.depth * 10 } : undefined}
        onMouseMove={() => onHover?.(index)}
        onClick={() => onPick(index)}
      >
        <OptionContent option={option} />
      </div>
    ))}
  </>
);

/** La rangée active reste visible dans sa liste. */
const useActiveVisible = (ref: React.RefObject<HTMLElement | null>, active: number) => {
  useLayoutEffect(() => {
    const list = ref.current;
    const row = list?.querySelectorAll<HTMLElement>('[role=option]')[active];
    if (!list || !row) return;
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }, [ref, active]);
};

/** Liste ouverte sous le champ, ou au-dessus s'il n'y a pas la place. */
const DropDown: React.FC<ListProps & { field: HTMLElement; onClose: () => void }> = ({ field, onClose, ...list }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<React.CSSProperties>({ visibility: 'hidden' });
  const latest = useRef(onClose);
  latest.current = onClose;

  useLayoutEffect(() => {
    const box = field.getBoundingClientRect();
    const row = ref.current?.querySelector<HTMLElement>('[role=option]')?.offsetHeight ?? 13;
    const wanted = Math.min(list.options.length, MAX_VISIBLE) * row + 2;
    const below = window.innerHeight - box.bottom;
    const isAbove = wanted > below && box.top > below;
    const room = isAbove ? box.top : below;
    const height = wanted <= room ? wanted : Math.max(1, Math.floor((room - 2) / row)) * row + 2;
    const { fontFamily, fontSize } = getComputedStyle(field);
    setPlace({ left: box.left, top: isAbove ? box.top - height : box.bottom, width: box.width, height, fontFamily, fontSize });
  }, [field, list.options.length]);

  useActiveVisible(ref, list.active);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.parentElement?.contains(target) && !field.contains(target)) latest.current();
    };
    const close = () => latest.current();
    document.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('blur', close);
      window.removeEventListener('resize', close);
    };
  }, [field]);

  return createPortal(
    <div
      data-popup=""
      // Le clavier reste au champ, et rien ne remonte à la fenêtre.
      onMouseDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <div ref={ref} id={list.id} role="listbox" className={styles.list} style={place}>
        <Options {...list} />
      </div>
    </div>,
    document.getElementById('root') ?? document.body
  );
};

/** Liste toujours ouverte dans la boîte, comme celles des fabricants d'imprimantes. */
const ListBox: React.FC<SelectProps & { size: number }> = ({ className = '', style, value, size, disabled, children, onChange, 'aria-label': label }) => {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const type = useTyping();
  const options = useMemo(() => readOptions(children), [children]);
  const index = options.findIndex((option) => option.value === String(value));

  useLabelledBy(ref, label);
  useActiveVisible(ref, index);

  const choose = (next: number) => {
    if (!disabled && next >= 0 && next !== index) onChange?.({ target: { value: options[next].value } });
  };

  return (
    <div
      ref={ref}
      data-select=""
      role="listbox"
      tabIndex={disabled ? undefined : 0}
      aria-label={label}
      aria-disabled={disabled || undefined}
      aria-activedescendant={index >= 0 ? `${id}-${index}` : undefined}
      className={`${styles.box} ${className}`}
      style={{ height: size * 13 + 4, ...style }}
      onMouseDown={(event) => {
        const row = (event.target as HTMLElement).closest('[role=option]');
        if (row) choose([...event.currentTarget.children].filter((child) => child.matches('[role=option]')).indexOf(row));
      }}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const target = moveByKey(event.key, index, options.length, size - 1) ?? (event.key.length === 1 ? findTyped(options, type(event.key), index) : null);
        if (target === null) return;
        event.preventDefault();
        choose(target);
      }}
    >
      <Options id={id} options={options} active={index} onPick={() => undefined} />
    </div>
  );
};

const ComboBox: React.FC<SelectProps> = ({ className = '', style, value, defaultValue, disabled = false, children, onChange, 'aria-label': label }) => {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const type = useTyping();
  const [own, setOwn] = useState(defaultValue);
  /** Rangée survolée ou choisie au clavier, tant que la liste est ouverte. */
  const [active, setActive] = useState<number | null>(null);
  const options = useMemo(() => readOptions(children), [children]);
  const chosen = value ?? own;
  const index = Math.max(0, chosen === undefined ? 0 : options.findIndex((option) => option.value === String(chosen)));
  const shown = options[index];
  const isOpen = active !== null;

  useLabelledBy(ref, label);

  const choose = (next: number) => {
    if (next < 0 || next === index || !options[next]) return;
    setOwn(options[next].value);
    onChange?.({ target: { value: options[next].value } });
  };
  const pick = (next: number | null) => {
    setActive(null);
    if (next !== null) choose(next);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (disabled || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    const done = () => {
      event.preventDefault();
      event.stopPropagation();
    };

    if (key === 'F4' || (event.altKey && (key === 'ArrowDown' || key === 'ArrowUp'))) {
      done();
      if (isOpen) pick(active);
      else setActive(index);
      return;
    }
    if (event.altKey) return;
    if (isOpen && (key === 'Enter' || key === 'Tab')) {
      if (key === 'Enter') done();
      pick(active);
      return;
    }
    if (isOpen && key === 'Escape') {
      done();
      setActive(null);
      return;
    }
    const from = active ?? index;
    const target = moveByKey(key, from, options.length, 10) ?? (key.length === 1 && key !== ' ' ? findTyped(options, type(key), from) : null);
    if (target === null) return;
    done();
    if (target < 0) return;
    if (isOpen) setActive(target);
    else choose(target);
  };

  return (
    <div
      ref={ref}
      data-select=""
      role="combobox"
      tabIndex={disabled ? undefined : 0}
      aria-haspopup="listbox"
      aria-expanded={isOpen}
      aria-controls={isOpen ? id : undefined}
      aria-activedescendant={isOpen ? `${id}-${active}` : undefined}
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={`${styles.select} ${className}`}
      style={style}
      onMouseDown={(event) => {
        if (event.button !== 0 || disabled || !(event.target as HTMLElement).closest('[data-select]')) return;
        // Une étiquette autour du champ ne doit pas reprendre le clavier.
        event.preventDefault();
        ref.current?.focus();
        setActive(isOpen ? null : index);
      }}
      onKeyDown={handleKeyDown}
      onBlur={() => setActive(null)}
    >
      <span className={styles.value}>{shown && <OptionContent option={shown} />}</span>
      {/* La plus longue option donne sa largeur au champ, sans exister comme texte. */}
      <span className={styles.sizer} aria-hidden="true">
        {options.map((option, position) => (
          <i key={position} data-label={option.label} data-wide={option.icon || option.swatch ? '' : undefined} />
        ))}
      </span>
      {isOpen && ref.current && (
        <DropDown id={id} field={ref.current} options={options} active={active} onHover={setActive} onPick={pick} onClose={() => setActive(null)} />
      )}
    </div>
  );
};

/** Liste déroulante de Windows XP, et sa forme toujours ouverte avec `size`. */
export const Select: React.FC<SelectProps> = ({ size, ...props }) => (size ? <ListBox size={size} {...props} /> : <ComboBox {...props} />);
