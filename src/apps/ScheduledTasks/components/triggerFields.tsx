import React from 'react';
import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { ALL_MONTHS, monthName, Trigger, weekdayName } from '../schedule';
import { NumberField } from './fields';

/** Lundi d'abord, comme sur la feuille d'origine. */
const DAYS = [1, 2, 3, 4, 5, 6, 0];

interface ChecksProps {
  items: number[];
  checked: number[];
  labelOf: (item: number) => string;
  /** Bords gauches des colonnes, puis hauteur de la première case et écart entre deux cases. */
  columns: number[];
  top: number;
  step: number;
  perColumn: number;
  onChange: (checked: number[]) => void;
}

const Checks: React.FC<ChecksProps> = ({ items, checked, labelOf, columns, top, step, perColumn, onChange }) =>
  items.map((item, index) => {
    const column = Math.min(columns.length - 1, Math.floor(index / perColumn));
    return (
      <At key={item} box={[columns[column], top + (index - column * perColumn) * step, 82, 16]}>
        <Checkbox
          label={labelOf(item)}
          checked={checked.includes(item)}
          onChange={({ target }) => onChange(items.filter((other) => (other === item ? target.checked : checked.includes(other))))}
        />
      </At>
    );
  });

type GridProps = Pick<ChecksProps, 'columns' | 'top' | 'step' | 'perColumn' | 'onChange'>;

export const DayList: React.FC<GridProps & { days: number[] }> = ({ days, ...grid }) => {
  const { i18n } = useTranslation();
  return <Checks items={DAYS} checked={days} labelOf={(day) => weekdayName(day, i18n.language)} {...grid} />;
};

export const MonthList: React.FC<GridProps & { months: number[]; isShort?: boolean }> = ({ months, isShort, ...grid }) => {
  const { t, i18n } = useTranslation('ScheduledTasks');
  return <Checks items={ALL_MONTHS} checked={months} labelOf={(month) => (isShort ? t(`month.${month}`) : monthName(month, i18n.language))} {...grid} />;
};

interface NthDayProps {
  trigger: Trigger;
  onChange: (changes: Partial<Trigger>) => void;
  /** Hauts des deux rangées, bords gauches des boutons, du premier champ et du second. */
  rows: [number, number];
  x: [number, number, number];
  widths: [number, number];
  suffixX?: number;
}

/** « Le 15 » ou « Le premier lundi » du mois. */
export const NthDay: React.FC<NthDayProps> = ({ trigger, onChange, rows, x, widths, suffixX }) => {
  const { t, i18n } = useTranslation('ScheduledTasks');
  const { nth, monthDay } = trigger;
  const { rank, weekday } = nth ?? { rank: 1, weekday: 1 };
  return (
    <>
      <At box={[x[0], rows[0] + 3, 48, 16]}>
        <Radio name="monthly" aria-label={t('dayNumber')} label={t('the')} checked={!nth} onChange={() => onChange({ nth: undefined })} />
      </At>
      <At box={[x[1], rows[0], 50, 21]}>
        <NumberField label={t('dayNumber')} disabled={nth !== undefined} value={monthDay} max={31} onChange={(value) => onChange({ monthDay: value })} />
      </At>
      <At box={[x[0], rows[1] + 3, 48, 16]}>
        <Radio name="monthly" aria-label={t('dayRank')} label={t('the')} checked={nth !== undefined} onChange={() => onChange({ nth: { rank, weekday } })} />
      </At>
      <At box={[x[1], rows[1], widths[0]]}>
        <Select aria-label={t('dayRank')} disabled={!nth} value={rank} onChange={({ target }) => onChange({ nth: { rank: Number(target.value), weekday } })}>
          {[1, 2, 3, 4, 5].map((value) => (
            <option key={value} value={value}>{t(`rank.${value}`)}</option>
          ))}
        </Select>
      </At>
      <At box={[x[2], rows[1], widths[1]]}>
        <Select aria-label={t('weekday')} disabled={!nth} value={weekday} onChange={({ target }) => onChange({ nth: { rank, weekday: Number(target.value) } })}>
          {DAYS.map((day) => (
            <option key={day} value={day}>{weekdayName(day, i18n.language)}</option>
          ))}
        </Select>
      </At>
      {suffixX && (
        <>
          <At box={[x[1] + 56, rows[0] + 4, 90]}>{t('ofMonth')}</At>
          <At box={[suffixX, rows[1] + 4, 60]}>{t('ofMonth')}</At>
        </>
      )}
    </>
  );
};
