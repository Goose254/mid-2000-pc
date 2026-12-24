import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdvancedDialog } from './AdvancedDialog';
import { CustomizeDesktopDialog } from './CustomizeDesktopDialog';
import { EffectsDialog } from './EffectsDialog';
import { MarqueeDialog } from './MarqueeDialog';
import { MonitorDialog } from './MonitorDialog';
import { SettingsTab } from './SettingsTab';
import { DesktopPreview, Monitor, SchemePreview, ThemePreview } from './Preview';
import { listThemes, LUNA_SCHEMES, parseTheme, usableTheme, writeTheme } from '../themes';
import styles from './display.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { getBaseName, useFsStore } from '@/common/fs';
import { isSameSize } from '@/common/screen/screenModes';
import { changeScreen, ScreenSettings, useScreenStore } from '@/common/screen/screenStore';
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
import { useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { tried } from '@/common/tips/triedStore';
import { InstalledStyle, listStyles, styleAt, styleToOpen } from '@/common/visualStyles/visualStyles';
import { imageSource, isTile, WALLPAPERS } from '@/common/wallpapers';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Select } from '@/components/atoms/Select/Select';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { ColorButton } from '@/components/organisms/ColorDialog/ColorButton';
import { FileDialog } from '@/components/organisms/FileDialog/FileDialog';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import { availableSavers } from '@/components/templates/Screensaver/savers';
import { ScreensaverCanvas } from '@/components/templates/Screensaver/ScreensaverCanvas';
import EnergyImage from '@/assets/pictures/energy.png';
import NoWallpaperIcon from '@/assets/icons/wallpaper-none.png';
import ImageIcon from '@/assets/icons/image-file.svg';

type Tab = 'themes' | 'desktop' | 'screensaver' | 'appearance' | 'settings';

export interface DisplayLaunchArgs {
  tab?: Tab;
  /** Fichier `.Theme` ou `.msstyles` à essayer. */
  path?: string;
}

const TABS: Tab[] = ['themes', 'desktop', 'screensaver', 'appearance', 'settings'];
const POSITIONS: WallpaperPosition[] = ['center', 'tile', 'stretch'];
/** Ce qu'un thème retient de l'affichage. */
const THEME_KEYS = ['wallpaper', 'position', 'color', 'scheme', 'styleFile'] as const;
const LUNA = 'luna';

/** Styles qui sont une astuce à eux seuls : Royale vient d'un site, les Inspirat ne sont pas signés. */
const noteStyle = (scheme: ColorScheme): void => {
  if (scheme.startsWith('inspirat')) tried('style-non-signe');
  if (scheme === 'royale') tried('style-royale');
  if (scheme === 'silver' || scheme === 'zune' || scheme === 'royale') tried('theme-argent-zune');
};

const withStyle = (settings: DisplaySettings, found: InstalledStyle | null): DisplaySettings => ({
  ...settings,
  ...withScheme(settings, found?.style.schemes[0].id ?? 'blue'),
  styleFile: found?.path ?? null,
});

/** Réglages que montre un fichier ouvert dans l'Explorateur ; un style refusé ne change rien. */
const openFile = (settings: DisplaySettings, path: string): DisplaySettings => {
  if (/\.msstyles$/i.test(path)) {
    const found = styleToOpen(path);
    return found ? withStyle(settings, found) : settings;
  }
  const theme = parseTheme(useFsStore.getState().readFile(path));
  return theme ? { ...settings, ...Object.fromEntries(THEME_KEYS.map((key) => [key, usableTheme(theme)[key]])) } : settings;
};

export const DisplayMainWindow = ({ windowId, args }: SingleWindowProps<DisplayLaunchArgs>) => {
  const { t } = useTranslation('DisplayProperties');
  const { t: tCommon } = useTranslation();
  const { settings, change } = useDisplayStore();
  const [draft, setDraft] = useState(() => (args?.path ? openFile(settings, args.path) : settings));
  const [dialog, setDialog] = useState<
    'saveTheme' | 'browse' | 'customize' | 'marquee' | 'noOptions' | 'effects' | 'advanced' | 'monitor' | null
  >(null);
  const savers = availableSavers(useInstalledProgramsStore((state) => state.settings.programs));
  const storedScreen = useScreenStore((state) => state.settings);
  const [screenDraft, setScreenDraft] = useState<Partial<ScreenSettings>>({});
  const screen = { ...storedScreen, ...screenDraft };
  const root = useFsStore((state) => state.root);
  const themes = useMemo(() => (root ? listThemes() : []), [root]);
  /** Le style essayé peut venir d'un dossier que Windows ne parcourt pas. */
  const visualStyles = useMemo(() => {
    const listed = root ? listStyles() : [];
    const isListed = listed.some(({ path }) => path.toLowerCase() === draft.styleFile?.toLowerCase());
    const current = draft.styleFile && !isListed ? styleAt(draft.styleFile) : null;
    return current ? [...listed, current] : listed;
  }, [root, draft.styleFile]);
  const visualStyle = visualStyles.find(({ path }) => path.toLowerCase() === draft.styleFile?.toLowerCase());
  const schemes = visualStyle?.style.schemes ?? LUNA_SCHEMES.map((id) => ({ id, name: t(`scheme.${id}`) }));
  const edit = (changes: Partial<DisplaySettings>) => setDraft((current) => ({ ...current, ...changes }));
  const hasChanges = (Object.keys(draft) as (keyof DisplaySettings)[]).some((key) => draft[key] !== settings[key]);
  const hasScreenChanges = !isSameSize(screen.size, storedScreen.size) || !isSameSize(screen.basicSize, storedScreen.basicSize) || screen.bits !== storedScreen.bits;

  const wallpapers = useMemo(() => {
    const nameOf = (id: string) => t(`wallpaper.${id}`);
    return WALLPAPERS.map(({ id }) => id).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  }, [t]);
  const isCustomWallpaper = draft.wallpaper !== null && !WALLPAPERS.some(({ id }) => id === draft.wallpaper);
  const theme = [{ path: 'xp', settings: DEFAULT_DISPLAY }, ...themes].find(({ settings: saved }) =>
    THEME_KEYS.every((key) => saved[key] === draft[key])
  );
  const run = (app: string) => () => void useAppsStore.getState().launchApp(app);

  const contents: Record<Tab, React.ReactNode> = {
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
              value={draft.screensaver && savers.includes(draft.screensaver) ? draft.screensaver : ''}
              onChange={(event) => edit({ screensaver: (event.target.value || null) as ScreensaverId | null })}
            >
              <option value="">{t('none')}</option>
              {savers.map((id) => (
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
              <Select
                value={visualStyle?.path ?? LUNA}
                onChange={({ target }) => setDraft((current) => withStyle(current, visualStyles.find(({ path }) => path === target.value) ?? null))}
              >
                <option value={LUNA}>{t('appearance.xpStyle')}</option>
                {visualStyles.map(({ path, style }) => (
                  <option key={path} value={path}>
                    {style.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className={styles.field}>
              {t('appearance.scheme')}
              <Select value={draft.scheme} onChange={(event) => edit(withScheme(draft, event.target.value as ColorScheme))}>
                {schemes.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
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
      <SettingsTab
        settings={draft}
        screen={screen}
        onChange={(changes) => setScreenDraft({ ...screenDraft, ...changes })}
        onTroubleshoot={run('helpctr.exe')}
        onAdvanced={() => setDialog('monitor')}
      />
    ),
  };

  return (
    <>
      <SheetWindow
        windowId={windowId}
        tabs={TABS.map((tab) => ({ label: t(`tab.${tab}`), content: contents[tab] }))}
        initialTab={TABS.indexOf(args?.tab ?? (/\.msstyles$/i.test(args?.path ?? '') ? 'appearance' : 'themes'))}
        hasChanges={hasChanges || hasScreenChanges}
        onApply={() => {
          if (draft.scheme !== settings.scheme) noteStyle(draft.scheme);
          change(draft);
          if (hasScreenChanges) changeScreen(screenDraft);
          setScreenDraft({});
        }}
      />
      {dialog === 'effects' && <EffectsDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {dialog === 'customize' && <CustomizeDesktopDialog windowId={windowId} onClose={() => setDialog(null)} />}
      {dialog === 'monitor' && <MonitorDialog windowId={windowId} screen={storedScreen} onClose={() => setDialog(null)} />}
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
