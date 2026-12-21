import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from '@/apps/InternetExplorer/components/browser.module.scss';

import { BLANK_URL, HOME_URL, urlOfInput } from '@/apps/InternetExplorer/address';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { SHEET_WINDOW, singleWindowApp, SingleWindowProps } from '@/apps/singleWindowApp';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';

/** « Propriétés de Internet » : page de démarrage et historique. */
const InternetOptionsWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'options' });
  const { homePage, visits, typed, setHomePage, clearHistory } = useWebStore();
  const [draft, setDraft] = useState(homePage);
  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={draft !== homePage}
      onApply={() => {
        const url = urlOfInput(draft);
        setHomePage(url);
        setDraft(url);
      }}
      tabs={[
        {
          label: t('general'),
          content: (
            <div className={styles.options}>
              <fieldset>
                <legend>{t('homePage')}</legend>
                <p>{t('homePageHint')}</p>
                <Input value={draft} aria-label={t('address')} onChange={(event) => setDraft(event.target.value)} />
                <div className={styles.downloadButtons}>
                  <Button disabled={visits.length === 0} onClick={() => setDraft(visits[0].url)}>
                    {t('current')}
                  </Button>
                  <Button onClick={() => setDraft(HOME_URL)}>{t('default')}</Button>
                  <Button onClick={() => setDraft(BLANK_URL)}>{t('blank')}</Button>
                </div>
              </fieldset>
              <fieldset>
                <legend>{t('history')}</legend>
                <p>{t('historyHint', { count: visits.length })}</p>
                <div className={styles.downloadButtons}>
                  <Button disabled={visits.length + typed.length === 0} onClick={clearHistory}>
                    {t('clearHistory')}
                  </Button>
                </div>
              </fieldset>
            </div>
          ),
        },
      ]}
    />
  );
};

/** « Options Internet » (`inetcpl.cpl`). */
export const InternetOptionsApp = singleWindowApp(InternetOptionsWindow, SHEET_WINDOW);
