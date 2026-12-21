import React, { useEffect } from 'react';
import styles from './WindowsXPLogoffScreen.module.scss';
import { useTranslation } from 'react-i18next';
import { playSound } from '@/common/sound/playSound';

interface WindowsXPLogoffScreenProps {
  /**
   * 'logoff'  → « Fermeture de la session… » (retour au logon)
   * 'shutdown' → « Windows va s'arrêter… » (extinction ou redémarrage)
   */
  variant: 'logoff' | 'shutdown';
  /** Appelé une fois l'animation terminée. */
  onComplete: () => void;
  /** Durée d'affichage avant `onComplete` (ms). */
  duration?: number;
}

/**
 * Écran transitoire de fin de session, visuellement calqué sur l'écran de logon
 * (dégradé bleu XP, séparateurs). Sert au « Fermeture de la session… » comme au
 * « Windows va s'arrêter… ».
 */
export const WindowsXPLogoffScreen: React.FC<WindowsXPLogoffScreenProps> = ({
  variant,
  onComplete,
  duration = 2600,
}) => {
  const { t } = useTranslation('common', { keyPrefix: 'session' });

  useEffect(() => {
    playSound('logoff');
    const timer = setTimeout(onComplete, duration);
    return () => clearTimeout(timer);
  }, [onComplete, duration]);

  const message = variant === 'shutdown' ? t('shuttingDown') : t('loggingOff');

  return (
    <div className={styles.logoff}>
      <div className={styles.topSeparator} />
      <div className={styles.content}>
        <div className={styles.spinner} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className={styles.message}>{message}</div>
        <div className={styles.subMessage}>{t('savingSettings')}</div>
      </div>
      <div className={styles.bottomSeparator} />
      <div className={styles.footer} />
    </div>
  );
};
