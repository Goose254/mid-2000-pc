import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdvancedDialog } from './AdvancedDialog';
import { CustomizeDesktopDialog } from './CustomizeDesktopDialog';
import { EffectsDialog } from './EffectsDialog';
import { MarqueeDialog } from './MarqueeDialog';
import { MonitorDialog } from './MonitorDialog';
import { DesktopPreview, Monitor, SchemePreview, ThemePreview } from './Preview';
import { listThemes, writeTheme } from '../themes';
import styles from './display.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { getBaseName, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import {
  ColorScheme,
  DEFAULT_DISPLAY,
  DisplaySettings,
  ScreensaverId,
  useDisplayStore,
  WallpaperPosition,
  withScheme,
} from '@/common/stores/displayStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { imageSource, isTile, WALLPAPERS } from '@/common/wallpapers';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { ColorButton } from '@/components/organisms/ColorDialog/ColorButton';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { SCREENSAVERS } from '@/components/templates/Screensaver/savers';
import { ScreensaverCanvas } from '@/components/templates/Screensaver/ScreensaverCanvas';
import EnergyImage from '@/assets/pictures/energy.png';
import NoWallpaperIcon from '@/assets/icons/wallpaper-none.png';
import ImageIcon from '@/assets/icons/image-file.svg';

export interface DisplayLaunchArgs {
  tab: 'themes' | 'desktop' | 'screensaver' | 'appearance' | 'settings';
}

const TABS: DisplayLaunchArgs['tab'][] = ['themes', 'desktop', 'screensaver', 'appearance', 'settings'];
const POSITIONS: WallpaperPosition[] = ['center', 'tile', 'stretch'];
/** Ce qu'un thème retient de l'affichage. */
const THEME_KEYS = ['wallpaper', 'position', 'color', 'scheme'] as const;
const SCHEMES: ColorScheme[] = ['blue', 'olive', 'silver'];

export const DisplayMainWindow = ({ windowId, args }: SingleWindowProps<DisplayLaunchArgs>) => {
  const { t } = useTranslation('DisplayProperties');
  const { t: tCommon } = useTranslation();
  const { settings, change } = useDisplayStore();
  const [draft, setDraft] = useState(settings);
  const [dialog, setDialog] = useState<
    'saveTheme' | 'browse' | 'customize' | 'marquee' | 'noOptions' | 'effects' | 'advanced' | 'monitor' | null
  >(null);
  const root = useFsStore((state) => state.root);
  const themes = useMemo(() => (root ? listThemes() : []), [root]);
  const edit = (changes: Partial<DisplaySettings>) => setDraft((current) => ({ ...current, ...changes }));
  const hasChanges = (Object.keys(draft) as (keyof DisplaySettings)[]).some((key) => draft[key] !== settings[key]);

  const wallpapers = useMemo(() => {
    const nameOf = (id: string) => t(`wallpaper.${id}`);
    return WALLPAPERS.map(({ id }) => id).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  }, [t]);
  const isCustomWallpaper = draft.wallpaper !== null && !WALLPAPERS.some(({ id }) => id === draft.wallpaper);
  const theme = [{ path: 'xp', settings: DEFAULT_DISPLAY }, ...themes].find(({ settings: saved }) =>
    THEME_KEYS.every((key) => saved[key] === draft[key])
  );
  const run = (app: string) => () => void useAppsStore.getState().launchApp(app);

  const contents: Record<DisplayLaunchArgs['tab'], React.ReactNode> = {
    themes: (
      <div className={styles.themes}>
        <p>{t('themes.description')}</p>
        <div className={styles.themeRow}>
          <label className={styles.field}>
            {t('themes.theme')}
            <Select
              value={theme?.path ?? 'modified'}
              onChange={({ target }) => {
                const chosen = target.value === 'xp' ? DEFAULT_DISPLAY : themes.find(({ path }) => path === target.value)?.settings;
                if (chosen) edit(Object.fromEntries(THEME_KEYS.map((key) => [key, chosen[key]])));
              }}
            >
              {!theme && <option value="modified">{t('themes.modified')}</option>}
              <option value="xp">Windows XP</option>
              {themes.map(({ path, name }) => (
                <option key={path} value={path}>
                  {name}
                </option>
              ))}
            </Select>
          </label>
          <Button onClick={() => setDialog('saveTheme')}>{t('themes.save')}</Button>
          <Button disabled={!theme || theme.path === 'xp'} onClick={() => theme && useFsStore.getState().remove(theme.path)}>
            {t('themes.delete')}
          </Button>
        </div>
        <div className={styles.field}>
          {t('themes.sample')}
          <ThemePreview settings={draft} />
        </div>
      </div>
    ),
    desktop: (
      <div className={styles.screenTab}>
        <Monitor>
          <DesktopPreview settings={draft} />
        </Monitor>
        <div className={styles.wallpaperRow}>
          <label className={styles.listLabel}>
            {t('desktop.background')}
            <div className={styles.list} role="listbox" aria-label={t('desktop.background')}>
              {[null, ...wallpapers, ...(isCustomWallpaper ? [draft.wallpaper] : [])].map((id) => (
                <button
                  key={id ?? 'none'}
                  type="button"
                  role="option"
                  aria-selected={draft.wallpaper === id}
                  onClick={() => edit(id === null || !WALLPAPERS.some((known) => known.id === id) ? { wallpaper: id } : { wallpaper: id, position: isTile(id) ? 'tile' : 'stretch' })}
                >
                  <img src={id === null ? NoWallpaperIcon : ImageIcon} alt="" />
                  <span>{id === null ? t('none') : isCustomWallpaper && id === draft.wallpaper ? getBaseName(id) : t(`wallpaper.${id}`)}</span>
                </button>
              ))}
            </div>
          </label>
          <div className={styles.wallpaperOptions}>
            <Button onClick={() => setDialog('browse')}>{t('browse')}</Button>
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
              <ColorButton windowId={windowId} color={draft.color} onChange={(color) => edit({ color })} />
            </label>
          </div>
        </div>
        <Button className={styles.customize} onClick={() => setDialog('customize')}>
          {t('desktop.customize')}
        </Button>
      </div>
    ),
    screensaver: (
      <div className={styles.screenTab}>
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
            <Button disabled={!draft.screensaver} onClick={() => setDialog(draft.screensaver === 'marquee' ? 'marquee' : 'noOptions')}>
              {t('screensaver.settings')}
            </Button>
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
          <div className={styles.delayRow}>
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
            <Checkbox
              label={t('screensaver.lock')}
              checked={draft.lockOnResume}
              disabled={!draft.screensaver}
              onChange={(event) => edit({ lockOnResume: event.target.checked })}
            />
          </div>
        </fieldset>
        <fieldset>
          <legend>{t('screensaver.power')}</legend>
          <div className={styles.power}>
            <img src={EnergyImage} alt="" />
            <div>
              <p>{t('screensaver.powerText')}</p>
              <Button onClick={run('powercfg.cpl')}>{t('screensaver.powerButton')}</Button>
            </div>
          </div>
        </fieldset>
      </div>
    ),
    appearance: (
      <div className={styles.appearance}>
        <SchemePreview scheme={draft.scheme} color={draft.color} />
        <div className={styles.appearanceRow}>
          <div>
            <label className={styles.field}>
              {t('appearance.style')}
              <Select defaultValue="xp">
                <option value="xp">{t('appearance.xpStyle')}</option>
              </Select>
            </label>
            <label className={styles.field}>
              {t('appearance.scheme')}
              <Select value={draft.scheme} onChange={(event) => edit(withScheme(draft, event.target.value as ColorScheme))}>
                {SCHEMES.map((scheme) => (
                  <option key={scheme} value={scheme}>
                    {t(`scheme.${scheme}`)}
                  </option>
                ))}
              </Select>
            </label>
            <label className={styles.field}>
              {t('appearance.fontSize')}
              <Select>
                <option>{t('appearance.normal')}</option>
              </Select>
            </label>
          </div>
          <div className={styles.appearanceButtons}>
            <Button onClick={() => setDialog('effects')}>{t('appearance.effects')}</Button>
            <Button onClick={() => setDialog('advanced')}>{t('advanced')}</Button>
          </div>
        </div>
      </div>
    ),
    settings: (
      <div className={styles.screenTab}>
        <Monitor>
          <DesktopPreview settings={draft}>
            <span className={styles.miniTaskbar} />
          </DesktopPreview>
        </Monitor>
        <div className={styles.monitorName}>
          {t('settings.display')}
          <br />
          {t('settings.monitor')}
        </div>
        <div className={styles.settingsRow}>
          <fieldset title={t('settings.note')}>
            <legend>{t('settings.resolution')}</legend>
            <div className={styles.resolution}>
              <span>{t('settings.less')}</span>
              <input
                type="range"
                data-ticks=""
                style={{ '--ticks': 5 } as React.CSSProperties}
                min={0}
                max={5}
                value={5}
                readOnly
                aria-label={t('settings.resolution')}
              />
              <span>{t('settings.more')}</span>
            </div>
            <div className={styles.pixels}>
              <span className="pixel-center">{t('settings.pixels', { width: window.innerWidth, height: window.innerHeight })}</span>
            </div>
          </fieldset>
          <fieldset>
            <legend>{t('settings.quality')}</legend>
            <Select aria-label={t('settings.quality')}>
              <option>{t('settings.bits', { count: window.screen.colorDepth === 24 ? 32 : window.screen.colorDepth })}</option>
            </Select>
            <div className={styles.spectrum} />
          </fieldset>
        </div>
        <div className={styles.settingsButtons}>
          <Button onClick={run('helpctr.exe')}>{t('settings.troubleshoot')}</Button>
          <Button onClick={() => setDialog('monitor')}>{t('advanced')}</Button>
        </div>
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
      {dialog === 'effects' && <EffectsDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {dialog === 'customize' && <CustomizeDesktopDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {dialog === 'monitor' && <MonitorDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {dialog === 'advanced' && (
        <AdvancedDialog windowId={windowId} settings={draft} onSubmit={(color) => edit({ color })} onClose={() => setDialog(null)} />
      )}
      {dialog === 'marquee' && (
        <MarqueeDialog windowId={windowId} text={draft.marqueeText} onSubmit={(marqueeText) => edit({ marqueeText })} onClose={() => setDialog(null)} />
      )}
      {dialog === 'noOptions' && (
        <MessageBox
          windowId={windowId}
          title={t('screensaver.title')}
          icon="info"
          message={t('screensaver.noOptions')}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => setDialog(null)}
        />
      )}
      {dialog === 'saveTheme' && (
        <FileDialog
          windowId={windowId}
          mode="save"
          initialName={`${t('themes.mine')}.Theme`}
          initialDirectory={SPECIAL_PATHS.myDocuments}
          filters={[{ label: t('themes.files'), extensions: ['theme'] }]}
          onSelect={(path) => {
            setDialog(null);
            writeTheme(path, draft);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'browse' && (
        <FileDialog
          windowId={windowId}
          mode="open"
          isBrowse
          initialDirectory={SPECIAL_PATHS.myPictures}
          filters={[{ label: t('desktop.pictures'), extensions: ['bmp', 'jpg', 'jpeg', 'png', 'gif'] }]}
          onSelect={(path) => {
            setDialog(null);
            if (imageSource(path)) edit({ wallpaper: path });
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
};
