import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

/** Onglet « Matériel » : le périphérique, son fabricant et son état. */
export const HardwareTab: React.FC<{ icon: string; device: string; kind: string }> = ({ icon, device, kind }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'hardware' });
  return (
    <div className={styles.panel}>
      <div className={styles.intro}>
        <img src={icon} alt="" />
        <span>{t('devices')}</span>
      </div>
      <div className={`${styles.list} ${styles.short}`}>
        <div>
          <span>{device}</span>
          <span>{kind}</span>
        </div>
      </div>
      <fieldset>
        <legend>{t('properties')}</legend>
        <p>{t('maker')}</p>
        <p>{t('place')}</p>
        <p>{t('state')}</p>
      </fieldset>
    </div>
  );
};
