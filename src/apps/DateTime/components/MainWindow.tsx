import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dateTime.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { setSystemTime, systemDate, systemNow } from '@/common/utils/systemClock';
import { Select } from '@/components/atoms/Select/Select';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { monthWeeks, withDate } from '../calendar';
import { AnalogClock } from './AnalogClock';
import { InternetTime } from './InternetTime';

const MONTHS = Array.from({ length: 12 }, (_, month) => month);
const YEARS = { min: 1980, max: 2099 };
const pad = (value: number): string => String(value).padStart(2, '0');

/** « Propriétés de Date et heure ». Le PC garde son heure à part de celle du vrai ordinateur. */
export const DateTimeMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('DateTime');
  const [now, setNow] = useState(systemDate);
  /** Date choisie, tant qu'elle n'est pas appliquée ; sinon la pendule tourne. */
  const [draft, setDraft] = useState<Date | null>(null);
  const shown = draft ?? now;

  useEffect(() => {
    const timer = setInterval(() => setNow(systemDate()), 1000);
    return () => clearInterval(timer);
  }, []);

  const firstDay = i18n.language.startsWith('fr') ? 1 : 0;
  const dayName = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' });
  const monthName = new Intl.DateTimeFormat(i18n.language, { month: 'long' });
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  const zoneName = new Intl.DateTimeFormat(i18n.language, { timeZoneName: 'long' })
    .formatToParts(shown)
    .find((part) => part.type === 'timeZoneName')?.value;
  const zoneOffset = new Intl.DateTimeFormat('en', { timeZoneName: 'longOffset' })
    .formatToParts(shown)
    .find((part) => part.type === 'timeZoneName')?.value;

  const changeTime = (value: string) => {
    const [hours, minutes, seconds = 0] = value.split(':').map(Number);
    if ([hours, minutes, seconds].some(Number.isNaN)) return;
    const next = new Date(shown);
    next.setHours(hours, minutes, seconds);
    setDraft(next);
  };

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={draft !== null}
      onApply={() => {
        if (draft) setSystemTime(draft.getTime());
        setDraft(null);
        setNow(new Date(systemNow()));
      }}
      tabs={[
        {
          label: t('dateTime'),
          content: (
            <div className={styles.dateTime}>
              <fieldset>
                <legend>{t('date')}</legend>
                <div className={styles.selects}>
                  <Select
                    aria-label={t('month')}
                    value={shown.getMonth()}
                    onChange={(event) => setDraft(withDate(shown, shown.getFullYear(), Number(event.target.value)))}
                  >
                    {MONTHS.map((month) => (
                      <option key={month} value={month}>
                        {monthName.format(new Date(2005, month, 1))}
                      </option>
                    ))}
                  </Select>
                  <input
                    type="number"
                    aria-label={t('year')}
                    min={YEARS.min}
                    max={YEARS.max}
                    value={shown.getFullYear()}
                    onChange={(event) => {
                      const year = Number(event.target.value);
                      if (year >= YEARS.min && year <= YEARS.max) setDraft(withDate(shown, year, shown.getMonth()));
                    }}
                  />
                </div>
                <table className={styles.calendar}>
                  <thead>
                    <tr>
                      {/* Le 2 janvier 2005 est un dimanche. */}
                      {Array.from({ length: 7 }, (_, index) => (
                        <th key={index}>{dayName.format(new Date(2005, 0, 2 + firstDay + index))}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {monthWeeks(shown.getFullYear(), shown.getMonth(), firstDay).map((week, index) => (
                      <tr key={index}>
                        {week.map((day, column) => (
                          <td key={column}>
                            {day && (
                              <button
                                type="button"
                                aria-pressed={day === shown.getDate()}
                                onClick={() => setDraft(withDate(shown, shown.getFullYear(), shown.getMonth(), day))}
                              >
                                {day}
                              </button>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </fieldset>
              <fieldset className={styles.time}>
                <legend>{t('time')}</legend>
                <AnalogClock date={shown} />
                <input
                  type="time"
                  step={1}
                  aria-label={t('time')}
                  value={[shown.getHours(), shown.getMinutes(), shown.getSeconds()].map(pad).join(':')}
                  onChange={(event) => changeTime(event.target.value)}
                />
              </fieldset>
              <div className={styles.zone}>{t('currentZone', { zone: zoneName })}</div>
            </div>
          ),
        },
        {
          label: t('timeZone'),
          content: (
            <div className={styles.zonePanel}>
              <strong>
                ({zoneOffset}) {zoneName}
              </strong>
              <div>{timeZone}</div>
              <p>{t('zoneNote')}</p>
            </div>
          ),
        },
        {
          label: t('internetTime'),
          content: (
            <InternetTime
              onSync={() => {
                setDraft(null);
                setNow(new Date(systemNow()));
              }}
            />
          ),
        },
      ]}
    />
  );
};
