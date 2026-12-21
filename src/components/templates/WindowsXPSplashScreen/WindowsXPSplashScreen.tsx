import React, { useEffect } from 'react';
import styles from './WindowsXPSplashScreen.module.scss';
import { playSound } from '@/common/sound/playSound';
import { BootStage } from '../../../App';
import { useTranslation } from 'react-i18next';

export const WindowsXPSplashScreen: React.FC<{ onComplete: (bootStage?: BootStage) => void }> = ({ onComplete }) => {
  const { t } = useTranslation('common', { keyPrefix : 'splashScreen' });

  useEffect(() => {
    playSound('startup');
    const timer = setTimeout(() => onComplete('desktop'), 3000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className={styles.splashScreenContainer}>
      <div className={styles.splashScreenTopSeparator}></div>
      <div className={styles.splashScreenContent}>
        <div className={styles.splashScreenWelcome}>{t('welcome')}</div>
      </div>
      <div className={styles.splashScreenBottomSeparator}></div>
    </div>
  );
};
