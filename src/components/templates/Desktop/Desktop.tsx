import React, { CSSProperties, useEffect } from 'react';
import styles from './Desktop.module.scss';

import { TASKBAR_HEIGHT, TASKBAR_HEIGHT_CSS_VAR } from '@/common/constants/layout';
import { useAppsStore } from '@/common/stores/appsStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { WindowErrorBoundary } from '@/components/organisms/ErrorBoundary/WindowErrorBoundary';
import { FileDragLayer } from '@/components/organisms/FileDrag/FileDragLayer';
import { Taskbar } from '@/components/organisms/Taskbar/Taskbar';
import { Window } from '@/components/organisms/Window/Window';
import { WindowsShutdownOverlay } from '@/components/templates/WindowsShutdownOverlay/WindowsShutdownOverlay';
import { DesktopIcons } from './DesktopIcons';

import XPWallpaper from '@/assets/xp-wallpaper.jpg';

export const Desktop: React.FC = () => {
  const windows = useWindowsStore((state) => state.windows);
  const isShutdownOverlayVisible = useOverlaysStore((state) => state.isShutdownOverlayVisible);
  // Une application est en cours de chargement : curseur « flèche + sablier ».
  const isLaunchingApp = useAppsStore((state) => state.pendingLaunches > 0);

  // L'écran rétrécit : aucune fenêtre ne doit rester hors de portée.
  useEffect(() => {
    const { keepWindowsInWorkArea } = useWindowsStore.getState();
    window.addEventListener('resize', keepWindowsInWorkArea);
    return () => window.removeEventListener('resize', keepWindowsInWorkArea);
  }, []);

  return (
    <div
      className={`${styles.desktop} ${isLaunchingApp ? styles.launching : ''}`}
      style={
        {
          backgroundImage: `url(${XPWallpaper})`,
          // Hauteur de la barre des tâches, pour les feuilles SCSS du bureau
          // (barre des tâches, menu Démarrer).
          [TASKBAR_HEIGHT_CSS_VAR]: `${TASKBAR_HEIGHT}px`,
        } as CSSProperties
      }
    >
      <DesktopIcons />

      {/* Fenêtres : les réduites restent montées, `Window` les masque. */}
      {windows.map((window) => (
        <Window key={window.id} id={window.id}>
          <WindowErrorBoundary windowId={window.id} appPid={window.appPid}>
            {window.content}
          </WindowErrorBoundary>
        </Window>
      ))}

      <Taskbar />
      <FileDragLayer />

      {isShutdownOverlayVisible && <WindowsShutdownOverlay />}
    </div>
  );
};
