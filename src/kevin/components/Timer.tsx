import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './kevin.module.scss';

import { letHimIn, useCountdownStore } from '../countdown';

/** La fenêtre de PAPA.EXE. */
export const Timer: React.FC = () => {
  const { t } = useTranslation('kevin', { keyPrefix: 'timer' });
  const left = useCountdownStore((state) => Math.ceil(state.left));
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <div className={`${styles.timer} ${left <= 120 ? styles.late : ''}`}>
      <span>{t('label')}</span>
      <output role="timer" aria-label={t('label')}>{time}</output>
      <button type="button" onClick={letHimIn}>{t('ready')}</button>
      <small>{t('about')}</small>
    </div>
  );
};
