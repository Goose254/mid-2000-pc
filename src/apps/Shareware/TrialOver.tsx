import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './trial.module.scss';

import { homePageUrl } from '@/apps/HomePage/address';
import { formatNumber, linkAfter } from '@/apps/HomePage/engine/numbers';
import { useAppsStore } from '@/common/stores/appsStore';
import { Button } from '@/components/atoms/Button/Button';
import { LICENCES_URL, SharewareId, sharewareOf } from './catalog';

interface TrialOverProps {
  id: SharewareId;
  name: string;
  icon: string;
  onAgain: () => void;
  onQuit: () => void;
}

/** La minute est passée : recommencer, gagner la licence, ou s'en aller. */
export const TrialOver: React.FC<TrialOverProps> = ({ id, name, icon, onAgain, onQuit }) => {
  const { t, i18n } = useTranslation('Shareware', { keyPrefix: 'trial' });
  const price = formatNumber(sharewareOf(id).price, i18n.language);
  const visit = (url: string) => () => void useAppsStore.getState().launchApp('iexplore.exe', { url });
  return (
    <div className={styles.over}>
      <div className={styles.text}>
        <img src={icon} alt="" width={48} height={48} />
        <div>
          <h2>{t('over')}</h2>
          <p>{t('overText', { name })}</p>
          <p>{t('price', { price: price + linkAfter(price, i18n.language) })}</p>
          <p>
            <button type="button" className={styles.link} onClick={visit(LICENCES_URL)}>
              {t('noTime')}
            </button>
          </p>
        </div>
      </div>
      <div className={styles.buttons}>
        <Button type="button" data-autofocus="" onClick={onAgain}>{t('again')}</Button>
        <Button type="button" onClick={visit(homePageUrl())}>{t('page')}</Button>
        <Button type="button" onClick={onQuit}>{t('quit')}</Button>
      </div>
    </div>
  );
};
