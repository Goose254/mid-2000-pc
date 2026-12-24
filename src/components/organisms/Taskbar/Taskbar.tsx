import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Taskbar.module.scss';

import { getAppById, getAppName } from '@/apps/registry';
import { useAppsStore } from '@/common/stores/appsStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useTaskbarSettingsStore } from '@/common/stores/taskbarSettingsStore';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { selectTaskbarWindows, useWindowsStore } from '@/common/stores/windowsStore';
import { useSoundStore } from '@/common/sound/soundStore';
import { systemDate } from '@/common/utils/systemClock';
import { getAppIdFromPid } from '@/common/utils/windowId';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { TaskbarButton } from '@/components/atoms/TaskbarButton/TaskbarButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary';
import { BalloonTip } from './BalloonTip';
import { NotificationArea } from './NotificationArea';
import { StartMenu } from '../StartMenu/StartMenu';
import { TaskbarGroup } from './TaskbarGroup';
import { groupTaskbarWindows } from './taskbarGroups';
import { StartMenuDialogs } from '@/components/organisms/StartMenu/StartMenuDialogs';
import { TaskbarProperties } from './TaskbarProperties';
import { VolumeControl } from './VolumeControl';

import StartButtonLogo from '@/assets/start-button-logo.png';
import ShowDesktopIcon from '@/assets/icons/show-desktop.svg';

/** Programmes de « Lancement rapide », après « Afficher le Bureau ». */
const QUICK_LAUNCH = ['iexplore.exe', 'wmplayer.exe'];

export const Taskbar: React.FC = () => {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'taskbar' });
  const [date, setDate] = useState(systemDate);
  const [menu, setMenu] = useState<{ x: number; y: number; isClock: boolean } | null>(null);
  const { showsTaskbarProperties, setShowsTaskbarProperties } = useOverlaysStore();
  const [buttonsWidth, setButtonsWidth] = useState(Infinity);
  const startButtonRef = useRef<HTMLButtonElement | null>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);

  const toggleStartMenu = useStartMenuStore((state) => state.toggleStartMenu);
  const isStartMenuVisible = useStartMenuStore((state) => state.isStartMenuVisible);
  const windows = useWindowsStore((state) => state.windows);
  const toolIcons = useTaskbarStore((state) => state.toolIcons);
  const { settings, change } = useTaskbarSettingsStore();
  const showsVolume = useSoundStore((state) => state.settings.showTrayIcon);
  const { launchApp } = useAppsStore.getState();
  const { arrange, toggleDesktop } = useWindowsStore.getState();

  useEffect(() => {
    const dateTimer = setInterval(() => setDate(systemDate()), 1000);
    return () => clearInterval(dateTimer);
  }, []);

  useEffect(() => {
    const element = buttonsRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setButtonsWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const handleContextMenu = (event: React.MouseEvent) => {
    const target = event.target as Element;
    // Les boutons de fenêtre et le menu Démarrer ont leur propre menu.
    if (event.defaultPrevented || target.closest('[role="menu"], [data-taskbar-button]')) return;
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY, isClock: target.closest('[data-clock]') !== null });
  };

  const hasVisibleWindows = windows.some((window) => !window.isMinimized && !window.isElsewhere);
  const groups = groupTaskbarWindows(
    selectTaskbarWindows(windows),
    (window) => getAppIdFromPid(window.appPid),
    settings.groupSimilar ? buttonsWidth : Infinity
  );
  const isHidden = settings.autoHide && !isStartMenuVisible && !menu;

  return (
    <div className={`${styles.taskbar} ${isHidden ? styles.autoHide : ''}`} data-taskbar="" onContextMenu={handleContextMenu}>
      {isStartMenuVisible && <StartMenu triggerRef={startButtonRef} />}

      <button
        ref={startButtonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isStartMenuVisible}
        className={`${styles.startButton} ${isStartMenuVisible ? styles.active : ''}`}
        onClick={toggleStartMenu}
      >
        <img src={StartButtonLogo} alt="" />
        {t('start')}
      </button>

      {settings.showQuickLaunch && (
        <div className={styles.quickLaunch} role="toolbar" aria-label={t('quickLaunch')}>
          <button type="button" title={t('showDesktop')} aria-label={t('showDesktop')} onClick={toggleDesktop}>
            <img src={ShowDesktopIcon} alt="" />
          </button>
          {QUICK_LAUNCH.map(getAppById).map(
            (app) =>
              app && (
                <button key={app.id} type="button" title={getAppName(app)} aria-label={getAppName(app)} onClick={() => launchApp(app.id)}>
                  <img src={app.icons.xsmall} alt="" />
                </button>
              )
          )}
        </div>
      )}

      <div ref={buttonsRef} className={styles.taskbarWindowButtons}>
        {groups.map((group) =>
          group.windows.length > 1 ? (
            <TaskbarGroup key={group.appId} appId={group.appId} windows={group.windows} />
          ) : (
            <TaskbarButton key={group.windows[0].id} linkedWindow={group.windows[0]} />
          )
        )}
      </div>

      <div className={styles.taskbarTools}>
        {toolIcons.map(({ appPid, icon }) => (
          <ErrorBoundary key={appPid}>{icon}</ErrorBoundary>
        ))}
        <NotificationArea />
        {showsVolume && <VolumeControl />}
        {settings.showClock && (
          <span
            data-clock=""
            data-tray="clock"
            title={new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(date)}
            onDoubleClick={() => launchApp('timedate.cpl')}
          >
            {new Intl.DateTimeFormat(i18n.language, { hour: i18n.language.startsWith('en') ? 'numeric' : '2-digit', minute: '2-digit' }).format(date)}
          </span>
        )}
      </div>

      <BalloonTip />

      {menu && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          {menu.isClock && <MenuItem label={t('adjustDate')} onClick={() => launchApp('timedate.cpl')} />}
          {menu.isClock && <MenuSeparator />}
          <MenuItem label={t('toolbars')}>
            <FloatingMenu>
              <MenuItem
                label={t('quickLaunch')}
                mark={settings.showQuickLaunch && 'check'}
                onClick={() => change({ showQuickLaunch: !settings.showQuickLaunch })}
              />
            </FloatingMenu>
          </MenuItem>
          <MenuSeparator />
          <MenuItem label={t('cascade')} disabled={!hasVisibleWindows} onClick={() => arrange('cascade')} />
          <MenuItem label={t('tileHorizontally')} disabled={!hasVisibleWindows} onClick={() => arrange('horizontal')} />
          <MenuItem label={t('tileVertically')} disabled={!hasVisibleWindows} onClick={() => arrange('vertical')} />
          <MenuItem
            label={t(hasVisibleWindows || windows.length === 0 ? 'showDesktop' : 'showWindows')}
            disabled={windows.length === 0}
            onClick={toggleDesktop}
          />
          <MenuSeparator />
          <MenuItem label={t('taskManager')} onClick={() => launchApp('taskmgr.exe')} />
          <MenuSeparator />
          <MenuItem label={t('lock')} mark={settings.locked && 'check'} onClick={() => change({ locked: !settings.locked })} />
          <MenuItem label={t('properties')} onClick={() => setShowsTaskbarProperties(true)} />
        </ContextMenu>
      )}
      <StartMenuDialogs />
      {showsTaskbarProperties && <TaskbarProperties onClose={() => setShowsTaskbarProperties(false)} />}
    </div>
  );
};
