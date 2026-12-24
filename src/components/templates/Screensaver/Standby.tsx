import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Screensaver.module.scss';

import { usePowerStore } from '@/common/stores/powerStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { tried } from '@/common/tips/triedStore';

/** Durée de « Reprise de Windows », au sortir de la veille prolongée. */
const RESUME_MS = 2400;

/** Ordinateur en veille : écran noir jusqu'à une touche ou un clic. */
export const Standby: React.FC = () => {
  const { t } = useTranslation();
  const [isResuming, setIsResuming] = useState(false);
  const asksPassword = usePowerStore((state) => state.settings.askPassword);
  const isProtected = Boolean(useCurrentUser()?.password) && asksPassword;

  useEffect(() => {
    const resume = () => {
      const system = useSystemStore.getState();
      system.setStandby(false);
      if (isProtected) system.lock();
    };
    if (isResuming) {
      tried('veille-prolongee');
      const timer = window.setTimeout(resume, RESUME_MS);
      return () => window.clearTimeout(timer);
    }
    const wake = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      if (useSystemStore.getState().isHibernating) setIsResuming(true);
      else resume();
    };
    // `click` et non `pointerdown` : sinon le clic du réveil atteindrait le Bureau.
    window.addEventListener('click', wake, true);
    window.addEventListener('keydown', wake, true);
    return () => {
      window.removeEventListener('click', wake, true);
      window.removeEventListener('keydown', wake, true);
    };
  }, [isProtected, isResuming]);

  return (
    <div className={styles.screensaver} data-popup="" data-standby="">
      {isResuming && (
        <div className={styles.resuming}>
          {t('shutdown.resuming')}
          <span style={{ animationDuration: `${RESUME_MS}ms` }} />
        </div>
      )}
    </div>
  );
};
