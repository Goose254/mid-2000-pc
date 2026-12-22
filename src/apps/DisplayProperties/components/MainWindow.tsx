import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EffectsDialog } from './EffectsDialog';
import styles from './display.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { getBaseName } from '@/common/fs';
import {
  ColorScheme,
  DEFAULT_DISPLAY,
  DisplaySettings,
  ScreensaverId,
  useDisplayStore,
  WallpaperPosition,
} from '@/common/stores/displayStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { imageSource, wallpaperImage, WALLPAPERS } from '@/common/wallpapers';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { SCREENSAVERS } from '@/components/templates/Screensaver/savers';
import { ScreensaverCanvas } from '@/components/templates/Screensaver/ScreensaverCanvas';
import ImageIcon from '@/assets/icons/image-file.svg';

export interface DisplayLaunchArgs {
  tab: 'themes' | 'desktop' | 'screensaver' | 'appearance' | 'settings';
}

const TABS: DisplayLaunchArgs['tab'][] = ['themes', 'desktop', 'screensaver', 'appearance', 'settings'];
const POSITIONS: WallpaperPosition[] = ['center', 'tile', 'stretch'];
const SCHEMES: ColorScheme[] = ['blue', 'olive', 'silver'];

/** Moniteur dessiné autour de l'aperçu. */
const Monitor: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className={styles.monitor}>
    <div className={styles.screen}>{children}</div>
    <div className={styles.stand} />
  </div>
);

const DesktopPreview: React.FC<{ settings: DisplaySettings }> = ({ settings }) => {
  const image = wallpaperImage(settings.wallpaper);
  return (
    <div
      className={styles.desktopPreview}
      style={{
        backgroundColor: settings.color,
        backgroundImage: image ? `url("${image}")` : undefined,
        backgroundSize: { center: '42%', tile: '20%', stretch: '100% 100%' }[settings.position],
        backgroundRepeat: settings.position === 'tile' ? 'repeat' : 'no-repeat',
        backgroundPosition: settings.position === 'tile' ? '0 0' : 'center',
      }}
    />
  );
};

/** Deux fenêtres miniatures aux couleurs du modèle. */
const SchemePreview: React.FC<{ scheme: ColorScheme }> = ({ scheme }) => {
  const { t } = useTranslation('DisplayProperties');
  return (
    <div className={styles.schemePreview} data-scheme={scheme}>
      <div className={`${styles.miniWindow} ${styles.miniInactive}`}>
        <div className={styles.miniTitle}>{t('preview.inactive')}</div>
      </div>
      <div className={styles.miniWindow}>
        <div className={styles.miniTitle}>
          {t('preview.active')}
          <span className={styles.miniClose}>×</span>
        </div>
        <div className={styles.miniBody}>{t('preview.text')}</div>
      </div>
      <div className={styles.miniMessage}>
        <div className={styles.miniTitle}>{t('preview.message')}</div>
        <span className={styles.miniButton}>OK</span>
      </div>
    </div>
  );
};

export const DisplayMainWindow = ({ windowId, args }: SingleWindowProps<DisplayLaunchArgs>) => {
  const { t } = useTranslation('DisplayProperties');
  const { settings, change } = useDisplayStore();
  const [draft, setDraft] = useState(settings);
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [hasEffects, setHasEffects] = useState(false);
  const edit = (changes: Partial<DisplaySettings>) => setDraft((current) => ({ ...current, ...changes }));
  const hasChanges = (Object.keys(draft) as (keyof DisplaySettings)[]).some((key) => draft[key] !== settings[key]);

  const isCustomWallpaper = draft.wallpaper !== null && !WALLPAPERS.some(({ id }) => id === draft.wallpaper);
  const isDefaultTheme =
    draft.wallpaper === DEFAULT_DISPLAY.wallpaper && draft.scheme === DEFAULT_DISPLAY.scheme && draft.position === DEFAULT_DISPLAY.position;

  const contents: Record<DisplayLaunchArgs['tab'], React.ReactNode> = {
    themes: (
      <div className={styles.column}>
        <p>{t('themes.description')}</p>
        <label className={styles.field}>
          {t('themes.theme')}
          <Select
            value={isDefaultTheme ? 'xp' : 'modified'}
            onChange={(event) => {
              if (event.target.value === 'xp') {
                edit({ wallpaper: DEFAULT_DISPLAY.wallpaper, scheme: DEFAULT_DISPLAY.scheme, position: DEFAULT_DISPLAY.position, color: DEFAULT_DISPLAY.color });
              }
            }}
          >
            {!isDefaultTheme && <option value="modified">{t('themes.modified')}</option>}
            <option value="xp">Windows XP</option>
          </Select>
        </label>
        <div>{t('themes.sample')}</div>
        <div className={styles.themeSample}>
          <DesktopPreview settings={draft} />
          <SchemePreview scheme={draft.scheme} />
        </div>
      </div>
    ),
    desktop: (
      <div className={styles.column}>
        <Monitor>
          <DesktopPreview settings={draft} />
        </Monitor>
        <div className={styles.wallpaperRow}>
          <label className={styles.listLabel}>
            {t('desktop.background')}
            <div className={styles.list} role="listbox" aria-label={t('desktop.background')}>
              {[null, ...WALLPAPERS.map(({ id }) => id), ...(isCustomWallpaper ? [draft.wallpaper] : [])].map((id) => (
                <button
                  key={id ?? 'none'}
                  type="button"
                  role="option"
                  aria-selected={draft.wallpaper === id}
                  onClick={() => edit({ wallpaper: id })}
                >
                  <img src={ImageIcon} alt="" />
                  {id === null ? t('none') : isCustomWallpaper && id === draft.wallpaper ? getBaseName(id) : t(`wallpaper.${id}`)}
                </button>
              ))}
            </div>
          </label>
          <div className={styles.wallpaperOptions}>
            <Button onClick={() => setIsBrowsing(true)}>{t('browse')}</Button>
            <label>
              {t('desktop.position')}
              <Select
                value={draft.position}
                disabled={draft.wallpaper === null}
                onChange={(event) => edit({ position: event.target.value as WallpaperPosition })}
              >
                {POSITIONS.map((position) => (
                  <option key={position} value={position}>
                    {t(`desktop.${position}`)}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              {t('desktop.color')}
              <input type="color" className={styles.color} value={draft.color} onChange={(event) => edit({ color: event.target.value })} />
            </label>
          </div>
        </div>
      </div>
    ),
    screensaver: (
      <div className={styles.column}>
        <Monitor>
          {draft.screensaver ? (
            <ScreensaverCanvas saver={draft.screensaver} text={draft.marqueeText} width={152} height={112} />
          ) : (
            <DesktopPreview settings={draft} />
          )}
        </Monitor>
        <fieldset>
          <legend>{t('screensaver.title')}</legend>
          <div className={styles.saverRow}>
            <Select
              aria-label={t('screensaver.title')}
              value={draft.screensaver ?? ''}
              onChange={(event) => edit({ screensaver: (event.target.value || null) as ScreensaverId | null })}
            >
              <option value="">{t('none')}</option>
              {SCREENSAVERS.map((id) => (
                <option key={id} value={id}>
                  {t(`screensaver.${id}`)}
                </option>
              ))}
            </Select>
            <Button
              disabled={!draft.screensaver}
              onClick={() => {
                change({ marqueeText: draft.marqueeText });
                useSystemStore.getState().previewScreensaver(draft.screensaver);
              }}
            >
              {t('screensaver.preview')}
            </Button>
          </div>
          {draft.screensaver === 'marquee' && (
            <label className={styles.saverText}>
              {t('screensaver.text')}
              <Input value={draft.marqueeText} maxLength={80} onChange={(event) => edit({ marqueeText: event.target.value })} />
            </label>
          )}
          <div className={styles.saverRow}>
            <label className={styles.delay}>
              {t('screensaver.delay')}
              <input
                type="number"
                min={1}
                max={999}
                value={draft.screensaverDelay}
                disabled={!draft.screensaver}
                onChange={(event) => edit({ screensaverDelay: Math.min(999, Math.max(1, Math.round(Number(event.target.value)) || 1)) })}
              />
              {t('screensaver.minutes')}
            </label>
          </div>
          <Checkbox
            label={t('screensaver.lock')}
            checked={draft.lockOnResume}
            disabled={!draft.screensaver}
            onChange={(event) => edit({ lockOnResume: event.target.checked })}
          />
        </fieldset>
      </div>
    ),
    appearance: (
      <div className={styles.column}>
        <SchemePreview scheme={draft.scheme} />
        <label className={styles.field}>
          {t('appearance.style')}
          <Select defaultValue="xp">
            <option value="xp">{t('appearance.xpStyle')}</option>
          </Select>
        </label>
        <label className={styles.field}>
          {t('appearance.scheme')}
          <Select value={draft.scheme} onChange={(event) => edit({ scheme: event.target.value as ColorScheme })}>
            {SCHEMES.map((scheme) => (
              <option key={scheme} value={scheme}>
                {t(`scheme.${scheme}`)}
              </option>
            ))}
          </Select>
        </label>
        <div className={styles.fontRow}>
          <label className={styles.field}>
            {t('appearance.fontSize')}
            <Select>
              <option>{t('appearance.normal')}</option>
            </Select>
          </label>
          <Button onClick={() => setHasEffects(true)}>{t('appearance.effects')}</Button>
        </div>
      </div>
    ),
    settings: (
      <div className={styles.column}>
        <Monitor>
          <DesktopPreview settings={draft} />
        </Monitor>
        <div>
          {t('settings.display')}
          <br />
          {t('settings.monitor')}
        </div>
        <div className={styles.settingsRow}>
          <fieldset>
            <legend>{t('settings.resolution')}</legend>
            {t('settings.pixels', { width: window.innerWidth, height: window.innerHeight })}
          </fieldset>
          <fieldset>
            <legend>{t('settings.quality')}</legend>
            {t('settings.bits', { count: window.screen.colorDepth === 24 ? 32 : window.screen.colorDepth })}
            <div className={styles.spectrum} />
          </fieldset>
        </div>
        <p className={styles.note}>{t('settings.note')}</p>
      </div>
    ),
  };

  return (
    <>
      <SheetWindow
        windowId={windowId}
        tabs={TABS.map((tab) => ({ label: t(`tab.${tab}`), content: contents[tab] }))}
        initialTab={args ? TABS.indexOf(args.tab) : 0}
        hasChanges={hasChanges}
        onApply={() => change(draft)}
      />
      {hasEffects && <EffectsDialog windowId={windowId} onClose={() => setHasEffects(false)} />}
      {isBrowsing && (
        <FileDialog
          windowId={windowId}
          mode="open"
          initialDirectory={SPECIAL_PATHS.myPictures}
          filters={[{ label: t('desktop.pictures'), extensions: ['bmp', 'jpg', 'jpeg', 'png', 'gif'] }]}
          onSelect={(path) => {
            setIsBrowsing(false);
            if (imageSource(path)) edit({ wallpaper: path });
          }}
          onClose={() => setIsBrowsing(false)}
        />
      )}
    </>
  );
};
