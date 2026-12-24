import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CustomizeDialog } from './CustomizeDialog';
import styles from './regional.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useAppsStore } from '@/common/stores/appsStore';
import { systemDate } from '@/common/utils/systemClock';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { tried } from '@/common/tips/triedStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';

const LANGUAGES = [
  { id: 'fr', name: 'Français (France)', locale: 'fr-FR', currency: 'EUR' },
  { id: 'en', name: 'English (United States)', locale: 'en-US', currency: 'USD' },
];

const COUNTRIES = ['AU', 'AT', 'BE', 'BR', 'CA', 'CH', 'CN', 'DE', 'DK', 'DZ', 'ES', 'FI', 'FR', 'GB', 'GR', 'IE', 'IN', 'IT', 'JP', 'KR', 'LU', 'MA', 'MX', 'NL', 'NO', 'NZ', 'PL', 'PT', 'RU', 'SE', 'SN', 'TN', 'TR', 'US', 'ZA'];
const CODE_PAGES = ['10000 (MAC - Roman)', '1252 (ANSI - Latin I)', '20127 (US-ASCII)', '28591 (ISO 8859-1 Latin I)', '437 (OEM - United States)', '65001 (UTF-8)', '850 (OEM - Multilingual Latin I)', '863 (OEM - Canadian French)'];

/** Pays choisi dans « Emplacement ». */
const useLocationStore = createSettingsStore('mid-2000-pc-location-v1', { country: navigator.language.split('-')[1]?.toUpperCase() ?? 'FR' });

/** « Options régionales et linguistiques » : la langue de tout le site. */
export const RegionalMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Regional');
  const current = i18n.resolvedLanguage ?? 'fr';
  const [language, setLanguage] = useState(current);
  const { locale, currency } = LANGUAGES.find(({ id }) => id === language) ?? LANGUAGES[0];
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useLocationStore);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const date = systemDate();

  const samples = [
    [t('number'), new Intl.NumberFormat(locale, { minimumFractionDigits: 2 }).format(123456789)],
    [t('currency'), new Intl.NumberFormat(locale, { style: 'currency', currency }).format(123456789)],
    [t('time'), new Intl.DateTimeFormat(locale, { timeStyle: 'medium' }).format(date)],
    [t('shortDate'), new Intl.DateTimeFormat(locale, { dateStyle: 'short' }).format(date)],
    [t('longDate'), new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)],
  ];

  const place = COUNTRIES.includes(draft.country) ? draft.country : LANGUAGES[0].locale.slice(3);
  const nameOfCountry = new Intl.DisplayNames([i18n.language], { type: 'region' });
  const countries = COUNTRIES.map((code) => ({ code, name: nameOfCountry.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name));
  const languages = LANGUAGES.map(({ id, name }) => (
    <option key={id} value={id}>
      {name}
    </option>
  ));

  return (
    <>
      <SheetWindow
        windowId={windowId}
        hasChanges={language !== current || hasChanges}
        onApply={() => {
          apply();
          void i18n.changeLanguage(language);
          if (language !== current) tried('windows-en-anglais');
        }}
        tabs={[
          {
            label: t('regionalOptions'),
            content: (
              <div className={styles.sheet}>
                <fieldset className={styles.formats}>
                  <legend>{t('standards')}</legend>
                  <p>{t('description')}</p>
                  <p>{t('choose')}</p>
                  <div className={styles.format}>
                    <Select aria-label={t('language')} value={language} onChange={(event) => setLanguage(event.target.value)}>
                      {languages}
                    </Select>
                    <Button onClick={() => setIsCustomizing(true)}>{t('customize')}</Button>
                  </div>
                  <div className={styles.samples}>{t('samples')}</div>
                  {samples.map(([label, value]) => (
                    <div key={label} className={styles.sample}>
                      <span>{label}</span>
                      <output>{value}</output>
                    </div>
                  ))}
                </fieldset>
                <fieldset>
                  <legend>{t('location')}</legend>
                  <p>{t('locationNote')}</p>
                  <Select aria-label={t('location')} value={place} onChange={({ target }) => edit({ country: target.value })}>
                    {countries.map(({ code, name }) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </fieldset>
              </div>
            ),
          },
          {
            label: t('languages'),
            content: (
              <div className={styles.sheet}>
                <fieldset>
                  <legend>{t('textServices')}</legend>
                  <p>{t('textServicesNote')}</p>
                  <Button className={styles.details} onClick={() => void useAppsStore.getState().launchApp('keyboard.cpl')}>
                    {t('details')}
                  </Button>
                </fieldset>
                <fieldset>
                  <legend>{t('supplemental')}</legend>
                  <p>{t('supplementalNote')}</p>
                  <Checkbox label={t('complexScripts')} defaultChecked disabled />
                  <Checkbox label={t('eastAsian')} defaultChecked disabled />
                </fieldset>
              </div>
            ),
          },
          {
            label: t('advanced'),
            content: (
              <div className={styles.sheet}>
                <fieldset>
                  <legend>{t('nonUnicode')}</legend>
                  <p>{t('nonUnicodeNote')}</p>
                  <Select aria-label={t('nonUnicode')} value={language} onChange={(event) => setLanguage(event.target.value)}>
                    {languages}
                  </Select>
                </fieldset>
                <fieldset>
                  <legend>{t('codePages')}</legend>
                  <div className={styles.codePages}>
                    {CODE_PAGES.map((page) => (
                      <Checkbox key={page} label={page} defaultChecked disabled />
                    ))}
                  </div>
                </fieldset>
              </div>
            ),
          },
        ]}
      />
      {isCustomizing && <CustomizeDialog windowId={windowId} locale={locale} currency={currency} onClose={() => setIsCustomizing(false)} />}
    </>
  );
};
