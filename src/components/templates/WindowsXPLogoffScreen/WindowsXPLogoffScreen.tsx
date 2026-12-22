import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WindowsXPLogoffScreen.module.scss';

import { playGoodbye } from '@/common/sound/playSound';
import { WelcomeBrand, WelcomeFrame } from '../WelcomeFrame/WelcomeFrame';

interface WindowsXPLogoffScreenProps {
  /** Ce qui suit la fermeture de session : l'écran d'accueil, ou l'arrêt. */
  variant: 'logoff' | 'shutdown';
  onComplete: () => void;
  /** Durée d'affichage avant `onComplete` (ms). */
  duration?: number;
}

/** Fin de session : les étapes se suivent sous le logo. */
export const WindowsXPLogoffScreen: React.FC<WindowsXPLogoffScreenProps> = ({ variant, onComplete, duration = 3000 }) => {
  const { t } = useTranslation('common', { keyPrefix: 'session' });
  const steps = variant === 'shutdown' ? ['loggingOff', 'savingSettings', 'shuttingDown'] : ['loggingOff', 'savingSettings'];
  const [step, setStep] = useState(0);
  const stepCount = steps.length;

  useEffect(() => {
    playGoodbye(variant);
    const timer = setTimeout(onComplete, duration);
    const stepTimer = setInterval(() => setStep((current) => Math.min(current + 1, stepCount - 1)), duration / 4);
    return () => {
      clearTimeout(timer);
      clearInterval(stepTimer);
    };
  }, [onComplete, duration, stepCount, variant]);

  return (
    <WelcomeFrame className={styles.logoff}>
      <WelcomeBrand message={t(steps[step])} />
    </WelcomeFrame>
  );
};
