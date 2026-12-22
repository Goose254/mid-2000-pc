import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './regional.module.scss';

import { systemDate } from '@/common/utils/systemClock';
import { Select } from '@/components/atoms/Select/Select';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';

interface CustomizeDialogProps {
  windowId: string;
  locale: string;
  currency: string;
  onClose: () => void;
}

const partOf = (parts: { type: string; value: string }[], type: string): string => parts.find((part) => part.type === type)?.value ?? '';

/** « Personnaliser les options régionales » : le détail des formats de la langue. */
export const CustomizeDialog: React.FC<CustomizeDialogProps> = ({ windowId, locale, currency, onClose }) => {
  const { t } = useTranslation('Regional');
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: 2 });
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency });
  const parts = number.formatToParts(-123456789.5);
  const date = systemDate();
  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'medium' });
  const isTwelveHours = time.resolvedOptions().hour12 === true;
  const timePattern = isTwelveHours ? 'h:mm:ss tt' : 'HH:mm:ss';

  const tab = (label: string, samples: [string, string][], fields: [string, string][]) => ({
    label,
    content: (
      <div className={styles.sheet}>
        <fieldset>
          <legend>{t('sample')}</legend>
          {samples.map(([name, value]) => (
            <div key={name} className={styles.sample}>
              <span>{name}</span>
              <output>{value}</output>
            </div>
          ))}
        </fieldset>
        <div className={styles.formatFields}>
          {fields.map(([name, value]) => (
            <label key={name}>
              {name}
              <Select>
                <option>{value}</option>
              </Select>
            </label>
          ))}
        </div>
      </div>
    ),
  });

  return (
    <SheetDialog
      windowId={windowId}
      title={t('customizeTitle')}
      width={388}
      panelHeight={350}
      hasChanges={false}
      onApply={() => undefined}
      onClose={onClose}
      tabs={[
        tab(
          t('numbers'),
          [
            [t('positive'), number.format(123456789)],
            [t('negative'), number.format(-123456789)],
          ],
          [
            [t('decimalSymbol'), partOf(parts, 'decimal')],
            [t('decimals'), '2'],
            [t('groupSymbol'), partOf(parts, 'group')],
            [t('grouping'), number.format(123456789).slice(0, -3)],
            [t('negativeSign'), partOf(parts, 'minusSign')],
            [t('negativeFormat'), new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).format(-1.1)],
          ]
        ),
        tab(
          t('currencyTab'),
          [
            [t('positive'), money.format(123456789)],
            [t('negative'), money.format(-123456789)],
          ],
          [
            [t('currencySymbol'), partOf(money.formatToParts(1), 'currency')],
            [t('positiveFormat'), money.format(1.1)],
            [t('negativeFormat'), money.format(-1.1)],
            [t('decimalSymbol'), partOf(parts, 'decimal')],
            [t('decimals'), '2'],
            [t('groupSymbol'), partOf(parts, 'group')],
          ]
        ),
        tab(t('timeTab'), [[t('timeSample'), time.format(date)]], [
          [t('timeFormat'), timePattern],
          [t('timeSeparator'), ':'],
          [t('amSymbol'), isTwelveHours ? 'AM' : ''],
          [t('pmSymbol'), isTwelveHours ? 'PM' : ''],
        ]),
        tab(
          t('dateTab'),
          [
            [t('shortDate'), new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(date)],
            [t('longDate'), new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)],
          ],
          [
            [t('shortFormat'), isTwelveHours ? 'M/d/yy' : 'dd/MM/yyyy'],
            [t('dateSeparator'), '/'],
            [t('longFormat'), isTwelveHours ? 'dddd, MMMM dd, yyyy' : 'dddd d MMMM yyyy'],
          ]
        ),
      ]}
    />
  );
};
