import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WindowsXPShutdownScreen.module.scss';

import WindowsLogo from '@/assets/xp-boot-logo.png';
import { playDriveNoise } from '@/common/sound/driveNoise';
import Display from '@/components/wrapper/Display';

interface WindowsXPShutdownScreenProps {
  /** Rallume la machine : retour au BIOS. */
  onPowerOn: () => void;
  /** Ce n'est pas Windows qui a éteint : un écran sans courant ne dit rien. */
  isCut: boolean;
}

/** « Vous pouvez maintenant éteindre… », en mode texte graphique 640 × 480. */
export const WindowsXPShutdownScreen: React.FC<WindowsXPShutdownScreenProps> = ({ onPowerOn, isCut }) => {
  const { t } = useTranslation('common', { keyPrefix: 'session' });

  return (
    <div className={styles.shutdown}>
      <Display width={640} height={480}>
        <div className={styles.screen}>
          {!isCut && (
            <>
              <img src={WindowsLogo} alt="Microsoft Windows" />
              <p>{t('poweroff.message')}</p>
            </>
          )}
          <button
            type="button"
            aria-label={t('poweroff.restart')}
            title={t('poweroff.restart')}
            onClick={() => {
              playDriveNoise('button');
              onPowerOn();
            }}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M12 3v9M7.600 6.400a7 7 0 1 0 8.800 0" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </Display>
    </div>
  );
};
