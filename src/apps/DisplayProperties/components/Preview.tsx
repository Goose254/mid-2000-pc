import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './preview.module.scss';

import type { ColorScheme, DisplaySettings } from '@/common/stores/displayStore';
import { wallpaperImage } from '@/common/wallpapers';
import { Button } from '@/components/atoms/Button/Button';
import { TitleBar } from '@/components/molecules/TitleBar/TitleBar';
import { loadColorScheme } from '@/styles/colorScheme';
import MonitorImage from '@/assets/pictures/monitor.svg';
import RecycleBinIcon from '@/assets/windows-icons/shell32.dll_14_254-7.png';

/** L'aperçu montre de vraies fenêtres, que ni la souris ni le clavier n'atteignent. */
const INERT = { inert: '', 'aria-hidden': true } as React.HTMLAttributes<HTMLDivElement>;

/** Moniteur à tube autour d'un écran de 152 × 112. */
export const Monitor: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className={styles.monitor} style={{ backgroundImage: `url("${MonitorImage}")` }}>
    <div className={styles.screen}>{children}</div>
  </div>
);

/** Le Bureau, papier peint et couleur. */
export const DesktopPreview: React.FC<{ settings: DisplaySettings; children?: React.ReactNode }> = ({ settings, children }) => {
  const image = wallpaperImage(settings.wallpaper);
  return (
    <div
      className={styles.desktop}
      style={{
        backgroundColor: settings.color,
        backgroundImage: image ? `url("${image}")` : undefined,
        backgroundSize: { center: '42%', tile: '20%', stretch: '100% 100%' }[settings.position],
        backgroundRepeat: settings.position === 'tile' ? 'repeat' : 'no-repeat',
        backgroundPosition: settings.position === 'tile' ? '0 0' : 'center',
      }}
    >
      {children}
    </div>
  );
};

interface SampleWindowProps {
  title: string;
  isActive?: boolean;
  /** Message : la croix seule, sans document. */
  isMessage?: boolean;
  className: string;
  children?: React.ReactNode;
}

/** Fenêtre d'exemple : la barre de titre et le cadre sont ceux du modèle de couleurs. */
const SampleWindow: React.FC<SampleWindowProps> = ({ title, isActive = true, isMessage = false, className, children }) => {
  const button = { visible: !isMessage, enabled: true };
  return (
    <div className={`${styles.window} ${isActive ? '' : styles.inactive} ${className}`}>
      <TitleBar options={{ title, isActive, buttons: { minimize: button, maximize: button, close: { visible: true, enabled: true } } }} />
      <div className={`${styles.body} ${isMessage ? styles.message : ''}`}>
        {children}
        {!isMessage && isActive && (
          <div className={styles.scrollBar}>
            <span />
            <span />
            <span />
          </div>
        )}
      </div>
    </div>
  );
};

/** Charge le modèle montré, qui n'est pas forcément celui du Bureau. */
const useScheme = (scheme: ColorScheme) => {
  useEffect(() => void loadColorScheme(scheme), [scheme]);
};

/** « Aperçu » d'un thème : le Bureau, une fenêtre et la Corbeille. */
export const ThemePreview: React.FC<{ settings: DisplaySettings }> = ({ settings }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'preview' });
  useScheme(settings.scheme);
  return (
    <div className={styles.theme} data-color-scheme={settings.scheme} {...INERT}>
      <DesktopPreview settings={settings}>
        <SampleWindow title={t('active')} className={styles.themeWindow}>
          {t('text')}
        </SampleWindow>
        <img src={RecycleBinIcon} alt="" className={styles.bin} />
      </DesktopPreview>
    </div>
  );
};

/** Aperçu d'un modèle de couleurs : fenêtre inactive, active, et message. */
export const SchemePreview: React.FC<{ scheme: ColorScheme; color: string }> = ({ scheme, color }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'preview' });
  useScheme(scheme);
  return (
    <div className={styles.scheme} data-color-scheme={scheme} style={{ background: color }} {...INERT}>
      <SampleWindow title={t('inactive')} isActive={false} className={styles.behind} />
      <SampleWindow title={t('active')} className={styles.front}>
        {t('text')}
      </SampleWindow>
      <SampleWindow title={t('message')} isMessage className={styles.box}>
        <Button>OK</Button>
      </SampleWindow>
    </div>
  );
};
