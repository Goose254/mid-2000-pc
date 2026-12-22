import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './regional.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useAppsStore } from '@/common/stores/appsStore';
import { systemDate } from '@/common/utils/systemClock';
import { Button } from '@/components/atoms/Button/Button';
import { Select } from '@/components/atoms/Select/Select';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';

const LANGUAGES = [
  { id: 'fr', name: 'Français (France)', locale: 'fr-FR', currency: 'EUR' },
  { id: 'en', name: 'English (United States)', locale: 'en-US', currency: 'USD' },
];

/** « Options régionales et linguistiques » : la langue de tout le site. */
export const RegionalMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Regional');
  const current = i18n.resolvedLanguage ?? 'fr';
  const [language, setLanguage] = useState(current);
  const { locale, currency } = LANGUAGES.find(({ id }) => id === language) ?? LANGUAGES[0];
  const date = systemDate();

  const samples = [
    [t('number'), new Intl.NumberFormat(locale, { minimumFractionDigits: 2 }).format(123456789)],
    [t('currency'), new Intl.NumberFormat(locale, { style: 'currency', currency }).format(123456789)],
    [t('time'), new Intl.DateTimeFormat(locale, { timeStyle: 'medium' }).format(date)],
    [t('shortDate'), new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(date)],
    [t('longDate'), new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)],
  ];

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={language !== current}
      onApply={() => void i18n.changeLanguage(language)}
      tabs={[
        {
          label: t('regionalOptions'),
          content: (
            <fieldset className={styles.panel}>
              <legend>{t('standards')}</legend>
              <p>{t('description')}</p>
              <Select aria-label={t('language')} value={language} onChange={(event) => setLanguage(event.target.value)}>
                {LANGUAGES.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </Select>
              <div>{t('samples')}</div>
              {samples.map(([label, value]) => (
                <div key={label} className={styles.sample}>
                  <span>{label}</span>
                  <output>{value}</output>
                </div>
              ))}
            </fieldset>
          ),
        },
        {
          label: t('languages'),
          content: (
            <>
              <fieldset className={styles.panel}>
                <legend>{t('textServices')}</legend>
                <p>{t('textServicesNote')}</p>
                <Button onClick={() => void useAppsStore.getState().launchApp('keyboard.cpl')}>{t('details')}</Button>
              </fieldset>
              <br />
              <fieldset className={styles.panel}>
                <legend>{t('display')}</legend>
                <p>{t('displayNote')}</p>
              </fieldset>
            </>
          ),
        },
      ]}
    />
  );
};
