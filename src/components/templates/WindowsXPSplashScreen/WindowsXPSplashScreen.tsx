import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WindowsXPSplashScreen.module.scss';

import { playWelcome } from '@/common/sound/playSound';
import { useUsersStore } from '@/common/stores/usersStore';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { BootStage } from '../../../App';
import { WelcomeDivider, WelcomeFrame } from '../WelcomeFrame/WelcomeFrame';

/** « Bienvenue » : la session du compte choisi s'ouvre. Seul le logo cède sa place, comme dans `logonui.exe`. */
export const WindowsXPSplashScreen: React.FC<{ onComplete: (bootStage?: BootStage) => void }> = ({ onComplete }) => {
  const { t } = useTranslation();
  const user = useUsersStore((state) => state.users.find(({ id }) => id === state.currentUserId));

  useEffect(() => {
    playWelcome();
    const timer = setTimeout(() => onComplete('desktop'), 3000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <WelcomeFrame className={styles.splash}>
      <div className={styles.welcome}>{t('splashScreen.welcome')}</div>
      <WelcomeDivider />
      {user && (
        <div className={styles.account}>
          <Avatar avatar={user.avatar} name={user.name} size={48} framed />
          <div>
            {user.name}
            <small>{t('session.welcomeBack')}</small>
          </div>
        </div>
      )}
    </WelcomeFrame>
  );
};
