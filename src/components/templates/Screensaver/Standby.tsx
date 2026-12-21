import React, { useEffect } from 'react';
import styles from './Screensaver.module.scss';

import { useSystemStore } from '@/common/stores/systemStore';
import { useCurrentUser } from '@/common/stores/usersStore';

/** Ordinateur en veille : écran noir jusqu'à une touche ou un clic. */
export const Standby: React.FC = () => {
  const isProtected = Boolean(useCurrentUser()?.password);

  useEffect(() => {
    const wake = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      const system = useSystemStore.getState();
      system.setStandby(false);
      if (isProtected) system.lock();
    };
    // `click` et non `pointerdown` : sinon le clic du réveil atteindrait le Bureau.
    window.addEventListener('click', wake, true);
    window.addEventListener('keydown', wake, true);
    return () => {
      window.removeEventListener('click', wake, true);
      window.removeEventListener('keydown', wake, true);
    };
  }, [isProtected]);

  return <div className={styles.screensaver} data-popup="" data-standby="" />;
};
