import React from 'react';
import { useTranslation } from 'react-i18next';
import { DesktopPreview, Monitor } from './Preview';
import styles from './display.module.scss';

import { BASIC_MODES, isSameSize, SAFE_MODE, screenModes } from '@/common/screen/screenModes';
import type { ScreenSettings } from '@/common/screen/screenStore';
import { useCurrentScreen } from '@/common/screen/useCurrentScreen';
import { browserSize } from '@/common/screen/virtualScreen';
import type { DisplaySettings } from '@/common/stores/displayStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { Button } from '@/components/atoms/Button/Button';
import { Select } from '@/components/atoms/Select/Select';

interface SettingsTabProps {
  settings: DisplaySettings;
  screen: ScreenSettings;
  onChange: (changes: Partial<ScreenSettings>) => void;
  onTroubleshoot: () => void;
  onAdvanced: () => void;
}

/** Onglet « Paramètres » : la résolution et les couleurs de l'écran. */
export const SettingsTab: React.FC<SettingsTabProps> = ({ settings, screen, onChange, onTroubleshoot, onAdvanced }) => {
  const { t } = useTranslation('DisplayProperties');
  const { isBasic, isWide } = useCurrentScreen();
  const isSafeMode = useSystemStore((state) => state.isSafeMode);
  const native = browserSize();
  const modes = isSafeMode ? [SAFE_MODE] : isBasic ? BASIC_MODES : screenModes(native, isWide);
  const chosen = isBasic ? screen.basicSize : screen.size;
  const index = Math.max(0, modes.findIndex((mode) => isSameSize(mode, chosen)));
  const { width, height } = modes[index] ?? native;
  // Le petit écran prend les proportions du mode, dans le tube du moniteur.
  const scale = Math.min(152 / width, 112 / height);
  const share = Math.max(0.45, Math.min(1, 800 / width));

  const choose = (position: number) => {
    const mode = modes[position];
    onChange(isBasic ? { basicSize: mode ?? BASIC_MODES[0] } : { size: mode });
  };

  return (
    <div className={styles.screenTab}>
      <Monitor>
        <div className={styles.modePreview} style={{ width: Math.round(width * scale), height: Math.round(height * scale) }}>
          <DesktopPreview settings={settings}>
            <span className={styles.miniTaskbar} style={{ height: `${Math.max(3, Math.round(9 * share))}px` }} />
          </DesktopPreview>
        </div>
      </Monitor>
      <div className={styles.monitorName}>
        {t('settings.display')}
        <br />
        {t(isBasic ? 'settings.basicMonitor' : 'settings.monitor')}
      </div>
      <div className={styles.settingsRow}>
        <fieldset>
          <legend>{t('settings.resolution')}</legend>
          <div className={styles.resolution}>
            <span>{t('settings.less')}</span>
            <input
              type="range"
              data-ticks=""
              style={{ '--ticks': Math.max(1, modes.length - 1) } as React.CSSProperties}
              min={0}
              max={Math.max(1, modes.length - 1)}
              value={index}
              disabled={modes.length < 2}
              onChange={({ target }) => choose(Number(target.value))}
              aria-label={t('settings.resolution')}
              aria-valuetext={t('settings.pixels', { width, height })}
            />
            <span>{t('settings.more')}</span>
          </div>
          <div className={styles.pixels} title={modes[index] === null ? t('settings.note') : undefined}>
            <span className="pixel-center">{t(modes[index] === null ? 'settings.optimalPixels' : 'settings.pixels', { width, height })}</span>
          </div>
        </fieldset>
        <fieldset>
          <legend>{t('settings.quality')}</legend>
          {isBasic && !isSafeMode ? (
            <Select key="basic" aria-label={t('settings.quality')}><option>{t('settings.sixteenColors')}</option></Select>
          ) : (
            <Select key="full" aria-label={t('settings.quality')} value={isSafeMode ? 32 : screen.bits} onChange={({ target }) => onChange({ bits: Number(target.value) as ScreenSettings['bits'] })}>
              {!isSafeMode && <option value={16}>{t('settings.medium', { count: 16 })}</option>}
              <option value={32}>{t('settings.bits', { count: 32 })}</option>
            </Select>
          )}
          <div className={`${styles.spectrum} ${isBasic && !isSafeMode ? styles.sixteen : ''}`} />
        </fieldset>
      </div>
      <div className={styles.settingsButtons}>
        <Button onClick={onTroubleshoot}>{t('settings.troubleshoot')}</Button>
        <Button onClick={onAdvanced}>{t('advanced')}</Button>
      </div>
    </div>
  );
};
