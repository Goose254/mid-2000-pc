import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './scheduledTasks.module.scss';

import { systemNow } from '@/common/utils/systemClock';
import { Input } from '@/components/atoms/Input/Input';
import { Spinner } from '@/components/atoms/Spinner/Spinner';
import { DAY_MINUTES, dayOf, formatClock, formatDay, timeOf, weekdayName, weekdayOf } from '../schedule';

interface FieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

/** Nombre et ses deux flèches. */
export const NumberField: React.FC<FieldProps & { min?: number; max?: number }> = ({ label, value, onChange, disabled, min = 1, max = 9999 }) => {
  const step = (direction: number) => onChange(Math.max(min, Math.min(max, value + direction)));
  return (
    <div className={styles.spun} data-disabled={disabled || undefined}>
      <Input
        aria-label={label}
        inputMode="numeric"
        disabled={disabled}
        value={String(value)}
        // Vidé, le champ vaut zéro : c'est la validation qui le refuse, avec le message de Windows.
        onChange={({ target }) => /^\d*$/.test(target.value) && onChange(Math.min(max, Number(target.value)))}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          step(event.key === 'ArrowUp' ? 1 : -1);
        }}
      />
      <Spinner label={label} onStep={(direction) => !disabled && step(direction)} />
    </div>
  );
};

/** Heure : les flèches changent les heures ou les minutes, là où est le curseur. */
export const TimeField: React.FC<FieldProps> = ({ label, value, onChange, disabled }) => {
  const { i18n } = useTranslation();
  const [text, setText] = useState<string | null>(null);
  const part = useRef(60);
  const fieldRef = useRef<HTMLDivElement>(null);
  const shown = formatClock(value, i18n.language);

  const select = (input: HTMLInputElement, size: number) => {
    const colon = input.value.indexOf(':');
    part.current = size;
    if (size === 60) input.setSelectionRange(0, colon);
    else input.setSelectionRange(colon + 1, colon + 3);
  };
  const step = (direction: number) => {
    const size = part.current;
    // Les minutes tournent sans toucher à l'heure.
    onChange(size === 60 ? (value + direction * 60 + DAY_MINUTES) % DAY_MINUTES : Math.floor(value / 60) * 60 + ((value % 60) + direction + 60) % 60);
    setText(null);
    const input = fieldRef.current?.querySelector('input');
    if (input) requestAnimationFrame(() => document.activeElement === input && select(input, size));
  };
  const commit = () => {
    const [, hours, minutes, half] = text?.match(/^\s*(\d{1,2})\s*[:h.]\s*(\d{1,2})\s*([ap])?/i) ?? [];
    const hour = half ? (Number(hours) % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : Number(hours);
    if (hours !== undefined && hour < 24 && Number(minutes) < 60) onChange(hour * 60 + Number(minutes));
    setText(null);
  };

  return (
    <div ref={fieldRef} className={styles.spun} data-disabled={disabled || undefined}>
      <Input
        aria-label={label}
        disabled={disabled}
        value={text ?? shown}
        onChange={({ target }) => setText(target.value)}
        onFocus={({ target }) => select(target, 60)}
        onClick={({ currentTarget }) => select(currentTarget, (currentTarget.selectionStart ?? 0) > currentTarget.value.indexOf(':') ? 1 : 60)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            select(event.currentTarget, event.key === 'ArrowLeft' ? 60 : 1);
          }
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          step(event.key === 'ArrowUp' ? 1 : -1);
        }}
      />
      <Spinner label={label} onStep={(direction) => !disabled && step(direction)} />
    </div>
  );
};

interface CalendarProps {
  field: HTMLElement;
  value: number;
  onPick: (day: number) => void;
  onClose: () => void;
}

/** Calendrier déroulé sous un champ de date. */
const Calendar: React.FC<CalendarProps> = ({ field, value, onPick, onClose }) => {
  const { t, i18n } = useTranslation('ScheduledTasks', { keyPrefix: 'calendar' });
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<React.CSSProperties>({ visibility: 'hidden' });
  const selected = new Date(timeOf(value));
  const [month, setMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1).getTime());
  const first = dayOf(month);
  const firstWeekday = i18n.language.startsWith('fr') ? 1 : 0;
  const lead = (weekdayOf(first) - firstWeekday + 7) % 7 || 7;
  const today = dayOf(systemNow());
  const turn = (step: number) => {
    const date = new Date(month);
    setMonth(new Date(date.getFullYear(), date.getMonth() + step, 1).getTime());
  };

  useLayoutEffect(() => {
    const box = field.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = ref.current!;
    setPlace({ left: Math.max(0, Math.min(box.left, window.innerWidth - width)), top: box.bottom + height > window.innerHeight ? box.top - height : box.bottom });
  }, [field]);
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !field.contains(target)) latest.current();
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [field]);

  return createPortal(
    <div
      ref={ref}
      data-popup=""
      role="grid"
      aria-label={t('label')}
      className={styles.calendar}
      style={place}
      // Le clavier reste au champ, et rien ne remonte à la fenêtre.
      onMouseDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <header>
        <button type="button" tabIndex={-1} aria-label={t('previous')} onClick={() => turn(-1)} />
        {new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(month)}
        <button type="button" tabIndex={-1} aria-label={t('next')} onClick={() => turn(1)} />
      </header>
      <div className={styles.days}>
        {Array.from({ length: 7 }, (_, index) => (
          <b key={index}>{weekdayName((index + firstWeekday) % 7, i18n.language, 'short')}</b>
        ))}
        {Array.from({ length: 42 }, (_, index) => first - lead + index).map((day) => {
          const date = new Date(timeOf(day));
          return (
            <span
              key={day}
              role="gridcell"
              aria-selected={day === value}
              data-outside={date.getMonth() !== new Date(month).getMonth() || undefined}
              data-today={day === today || undefined}
              onClick={() => onPick(day)}
            >
              {date.getDate()}
            </span>
          );
        })}
      </div>
      <footer onClick={() => onPick(today)}>{t('today', { date: formatDay(today, i18n.language) })}</footer>
    </div>,
    document.getElementById('root') ?? document.body
  );
};

/** Date et son calendrier ; les flèches du clavier changent de jour. */
export const DateField: React.FC<FieldProps & { isLong?: boolean }> = ({ label, value, onChange, disabled, isLong }) => {
  const { i18n } = useTranslation();
  const ref = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const text = isLong ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(timeOf(value)) : formatDay(value, i18n.language);
  return (
    <>
      <button
        ref={ref}
        type="button"
        role="combobox"
        aria-label={label}
        aria-expanded={isOpen}
        className={styles.date}
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        onBlur={() => setIsOpen(false)}
        onKeyDown={(event) => {
          const steps: Record<string, number> = { ArrowUp: isOpen ? -7 : 1, ArrowDown: isOpen ? 7 : -1, ArrowLeft: -1, ArrowRight: 1 };
          if (event.key === 'Escape' && isOpen) {
            event.stopPropagation();
            setIsOpen(false);
          } else if (event.key in steps) {
            event.preventDefault();
            onChange(Math.max(0, value + steps[event.key]));
          }
        }}
      >
        <span>{text}</span>
      </button>
      {isOpen && ref.current && (
        <Calendar
          key={new Date(timeOf(value)).getMonth()}
          field={ref.current}
          value={value}
          onClose={() => setIsOpen(false)}
          onPick={(day) => {
            onChange(day);
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
};
