import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './systemRestore.module.scss';

import { isSameDay, nextDay, RestorePoint } from '../restore';
import { Page } from './Page';

const DAY_CELLS = Array.from({ length: 42 }, (_, index) => index);

interface CalendarProps {
  day: number;
  today: number;
  points: RestorePoint[];
  onPick: (day: number) => void;
}

/** Calendrier du mois : seuls les jours en gras, qui ont un point, se choisissent. */
const Calendar: React.FC<CalendarProps> = ({ day, today, points, onPick }) => {
  const { t, i18n } = useTranslation('SystemRestore', { keyPrefix: 'pick' });
  const shown = new Date(day);
  const [year, month] = [shown.getFullYear(), shown.getMonth()];
  const firstDay = i18n.language.startsWith('fr') ? 1 : 0;
  // Au moins un jour du mois précédent, comme le calendrier d'origine.
  const lead = (new Date(year, month, 1).getDay() - firstDay + 7) % 7 || 7;
  const cells = DAY_CELLS.map((index) => new Date(year, month, 1 - lead + index));
  const isValid = (time: number) => isSameDay(time, today) || points.some((point) => isSameDay(point.time, time));
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' });

  /** Passe au dernier jour en gras d'un autre mois, ou au premier si l'on avance. */
  const turnMonth = (direction: 1 | -1) => {
    const edge = direction > 0 ? new Date(year, month + 1, 0) : new Date(year, month, 1);
    const target = nextDay(edge.getTime(), direction, points, today);
    if (target !== edge.getTime()) onPick(target);
  };

  return (
    <div className={styles.calendar}>
      <div className={styles.bar}>
        <button type="button" title={t('previousMonth')} aria-label={t('previousMonth')} onClick={() => turnMonth(-1)}>&lt;</button>
        <span>{new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(shown)}</span>
        <button type="button" title={t('nextMonth')} aria-label={t('nextMonth')} onClick={() => turnMonth(1)}>&gt;</button>
      </div>
      <div
        role="grid"
        aria-label={t('calendar')}
        tabIndex={0}
        className={styles.days}
        onKeyDown={(event) => {
          const direction = ({ ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 } as const)[event.key];
          if (!direction) return;
          event.preventDefault();
          onPick(nextDay(day, direction, points, today));
        }}
      >
        {cells.slice(0, 7).map((date) => (
          <div key={date.getDay()} className={styles.weekday}>
            {weekday.format(date).replace('.', '').replace(/^./, (letter) => letter.toUpperCase())}
          </div>
        ))}
        {cells.map((date) => {
          const time = date.getTime();
          const isOutside = date.getMonth() !== month;
          const isBold = !isOutside && isValid(time);
          return (
            <div
              key={time}
              role="gridcell"
              aria-selected={isSameDay(time, day)}
              className={isOutside ? styles.outside : isBold ? styles.bold : undefined}
              onClick={isBold ? () => onPick(time) : undefined}
            >
              {date.getDate()}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface PickPageProps {
  points: RestorePoint[];
  today: number;
  /** Point choisi la fois d'avant (« Précédent » depuis la confirmation). */
  initial: RestorePoint | null;
  nameOf: (point: RestorePoint) => string;
  onBack: () => void;
  onNext: (point: RestorePoint) => void;
  onMissing: () => void;
  onCancel: () => void;
}

/** « Sélectionnez un point de restauration ». */
export const PickPage: React.FC<PickPageProps> = ({ points, today, initial, nameOf, onBack, onNext, onMissing, onCancel }) => {
  const { t, i18n } = useTranslation('SystemRestore', { keyPrefix: 'pick' });
  const { t: tPage } = useTranslation('SystemRestore');
  const [day, setDay] = useState(initial?.time ?? today);
  const [selected, setSelected] = useState(initial?.id);
  const listRef = useRef<HTMLUListElement>(null);
  const ofDay = points.filter((point) => isSameDay(point.time, day)).sort((a, b) => b.time - a.time || b.id - a.id);
  const point = ofDay.find(({ id }) => id === selected) ?? ofDay[0];
  const format = (options: Intl.DateTimeFormatOptions, time: number) => new Intl.DateTimeFormat(i18n.language, options).format(time);

  useEffect(() => listRef.current?.focus(), []);

  const goOn = () => (point ? onNext(point) : onMissing());
  return (
    <Page
      title={t('title')}
      buttons={[
        { label: tPage('back'), onClick: onBack },
        { label: tPage('next'), onClick: goOn, disabled: points.length === 0 },
        { label: tPage('cancel'), onClick: onCancel },
      ]}
    >
      <p className={styles.wide}>{t('text')}</p>
      <div className={styles.pickers}>
        <strong>{t('step1')}</strong>
        <strong>{t('step2')}</strong>
        <Calendar day={day} today={today} points={points} onPick={setDay} />
        <div className={styles.pointList}>
          <div className={styles.bar}>
            <button type="button" title={t('previousDay')} aria-label={t('previousDay')} onClick={() => setDay(nextDay(day, -1, points, today))}>&lt;</button>
            <span data-empty={ofDay.length === 0 || undefined}>{format({ dateStyle: 'full' }, day)}</span>
            <button type="button" title={t('nextDay')} aria-label={t('nextDay')} onClick={() => setDay(nextDay(day, 1, points, today))}>&gt;</button>
          </div>
          <ul
            ref={listRef}
            role="listbox"
            aria-label={t('points')}
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter') goOn();
              const step = ({ ArrowUp: -1, ArrowDown: 1 } as const)[event.key];
              if (!step) return;
              event.preventDefault();
              setSelected((ofDay[ofDay.indexOf(point) + step] ?? point)?.id);
            }}
          >
            {ofDay.map((item) => (
              <li key={item.id} role="option" title={t(`tip.${item.kind}`)} aria-selected={item === point} onClick={() => setSelected(item.id)}>
                {format({ timeStyle: 'short' }, item.time)}
                <span>{nameOf(item)}</span>
              </li>
            ))}
            {ofDay.length === 0 && <li className={styles.none}>{t(points.length === 0 ? 'none' : 'noneOnDay')}</li>}
          </ul>
        </div>
      </div>
    </Page>
  );
};
