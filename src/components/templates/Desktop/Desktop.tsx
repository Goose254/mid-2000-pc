import React, { CSSProperties, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Desktop.module.scss';

import { openHelpOfActiveWindow } from '@/apps/HelpCenter/openHelp';
import { TASKBAR_HEIGHT, TASKBAR_HEIGHT_CSS_VAR } from '@/common/constants/layout';
import { isRemoteSession, readRemote } from '@/common/network/link';
import { useAppsStore } from '@/common/stores/appsStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useLayersStore } from '@/common/stores/layersStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { useShellStore } from '@/common/stores/shellStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { isSecurityKeys } from '@/common/utils/securityKeys';
import { wallpaperImage } from '@/common/wallpapers';
import { ErrorBoundary } from '@/components/organisms/ErrorBoundary/ErrorBoundary';
import { WindowErrorBoundary } from '@/components/organisms/ErrorBoundary/WindowErrorBoundary';
import { FileJobsLayer } from '@/components/organisms/FileJobs/FileJobsLayer';
import { FileDragLayer } from '@/components/organisms/FileDrag/FileDragLayer';
import { Taskbar } from '@/components/organisms/Taskbar/Taskbar';
import { TooltipLayer } from '@/components/organisms/TooltipLayer/TooltipLayer';
import { MinimizedWindows } from '@/components/organisms/Window/MinimizedWindows';
import { Window } from '@/components/organisms/Window/Window';
import { Screensaver } from '@/components/templates/Screensaver/Screensaver';
import { Standby } from '@/components/templates/Screensaver/Standby';
import { WindowsShutdownOverlay } from '@/components/templates/WindowsShutdownOverlay/WindowsShutdownOverlay';
import { DesktopIcons } from './DesktopIcons';
import { InputEffects } from './InputEffects';
import { MissingFile } from './MissingFile';
import { ProgramNotices } from '@/apps/Programs/components/ProgramNotices';
import { PowerManager } from './PowerManager';
import { SessionAlerts } from './SessionAlerts';

/** Rappel aux quatre coins, sous les icônes et les fenêtres. */
const SafeMode: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className={styles.safeMode} aria-label={t('safeMode')}>
      {[0, 1, 2, 3].map((corner) => (
        <span key={corner}>{t('safeMode')}</span>
      ))}
      <span>Microsoft (R) Windows XP (R) (Build 2600.xpsp_sp3 : Service Pack 3)</span>
    </div>
  );
};

export const Desktop: React.FC = () => {
  const windows = useWindowsStore((state) => state.windows);
  const layers = useLayersStore((state) => state.layers);
  const powerDialog = useOverlaysStore((state) => state.powerDialog);
  const hasShell = useShellStore((state) => state.isRunning);
  const isStandby = useSystemStore((state) => state.isStandby);
  const { wallpaper, position, color } = useDisplayStore((state) => state.settings);
  const isSafeMode = useSystemStore((state) => state.isSafeMode);
  // Le Bureau à distance laisse le papier peint de côté, sauf sur une connexion rapide.
  const [hidesWallpaper] = useState(() => isRemoteSession() && !readRemote()?.hasWallpaper);
  const image = isSafeMode || hidesWallpaper ? null : wallpaperImage(wallpaper);
  // Une application est en cours de chargement : curseur « flèche + sablier ».
  const isLaunchingApp = useAppsStore((state) => state.pendingLaunches > 0);

  useEffect(() => {
    if (useSystemStore.getState().isPromptShell) void useAppsStore.getState().launchApp('cmd.exe');
  }, []);

  // L'écran rétrécit : aucune fenêtre ne doit rester hors de portée.
  useEffect(() => {
    const { keepWindowsInWorkArea } = useWindowsStore.getState();
    window.addEventListener('resize', keepWindowsInWorkArea);
    return () => window.removeEventListener('resize', keepWindowsInWorkArea);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isSecurity = isSecurityKeys(event);
      if (event.key !== 'F1' && !isSecurity) return;
      // Le navigateur ouvrirait sa propre aide.
      event.preventDefault();
      if (event.repeat) return;
      if (!isSecurity) openHelpOfActiveWindow();
      else if (!useSystemStore.getState().isLocked) useAppsStore.getState().launchApp('taskmgr.exe');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div
      data-desktop=""
      className={`${styles.desktop} ${styles[position]} ${isLaunchingApp ? styles.launching : ''}`}
      style={
        {
          backgroundColor: isSafeMode ? '#000' : color,
          backgroundImage: image ? `url("${image}")` : undefined,
          // Hauteur de la barre des tâches, pour les feuilles SCSS du bureau
          // (barre des tâches, menu Démarrer).
          [TASKBAR_HEIGHT_CSS_VAR]: `${TASKBAR_HEIGHT}px`,
        } as CSSProperties
      }
      // Sans `explorer.exe`, le papier peint nu n'a pas de menu : celui du navigateur ne doit pas s'ouvrir.
      onContextMenu={(event) => event.target === event.currentTarget && event.preventDefault()}
    >
      {isSafeMode && <SafeMode />}
      {hasShell && <DesktopIcons />}

      {/* Fenêtres : les réduites restent montées, `Window` les masque. */}
      {windows.map((window) => (
        <Window key={window.id} id={window.id}>
          <WindowErrorBoundary windowId={window.id} appPid={window.appPid}>
            {window.content}
          </WindowErrorBoundary>
        </Window>
      ))}

      {hasShell ? <Taskbar /> : <MinimizedWindows />}
      {layers.map(({ id, content }) => (
        <ErrorBoundary key={id}>{content}</ErrorBoundary>
      ))}
      <FileDragLayer />
      <FileJobsLayer />
      <TooltipLayer />
      <InputEffects />
      <PowerManager />
      <SessionAlerts />
      <ProgramNotices />
      <MissingFile />

      {powerDialog && <WindowsShutdownOverlay dialog={powerDialog} />}
      <Screensaver />
      {isStandby && <Standby />}
    </div>
  );
};
