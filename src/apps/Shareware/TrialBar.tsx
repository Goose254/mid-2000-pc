import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './trial.module.scss';

import { formatDelay } from '@/apps/HomePage/engine/numbers';
import { useAppsStore } from '@/common/stores/appsStore';
import { LICENCES_URL } from './catalog';

/** Languette en haut de l'écran : le temps qui reste à un programme sans licence. */
export const TrialBar: React.FC<{ name: string; icon: string; endsAt: number; onQuit: () => void }> = ({ name, icon, endsAt, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'trial' });
  const [left, setLeft] = useState(endsAt - Date.now());
  useEffect(() => {
    setLeft(endsAt - Date.now());
    const timer = setInterval(() => setLeft(endsAt - Date.now()), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  return (
    <div className={styles.bar} data-popup="" data-not-copied="" role="status" aria-live="off">
      <img src={icon} alt="" width={16} height={16} />
      <span>{t('left', { name })}</span>
      <b className={left < 10_000 ? styles.soon : undefined}>{formatDelay(left)}</b>
      <button type="button" className={styles.link} onClick={() => useAppsStore.getState().launchApp('iexplore.exe', { url: LICENCES_URL })}>
        {t('get')}
      </button>
      <button type="button" className={styles.cross} aria-label={t('quit')} title={t('quit')} onClick={onQuit} />
    </div>
  );
};
