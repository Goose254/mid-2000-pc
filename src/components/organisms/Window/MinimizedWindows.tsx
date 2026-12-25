import React from 'react';
import styles from './Window.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import type { WindowInfo } from '@/common/types/window';
import { TitleBar } from '@/components/molecules/TitleBar/TitleBar';
import { minimizedPlace, minimizedWindows } from './minimized';

const MinimizedWindow: React.FC<{ target: WindowInfo }> = ({ target }) => {
  const { id, title, icon, hideTitleIcon, fixedSize, isMaximized, buttons } = target;
  const { restoreWindow, toggleMaximizeWindow, requestCloseWindow } = useWindowsStore.getState();
  const { x, y, width } = minimizedPlace(id);
  const restore = () => restoreWindow(id);

  return (
    <div
      className={styles.minimized}
      style={{ left: x, top: y, width }}
      role="group"
      aria-label={title}
      // Le double appui n'est pas naturel au doigt : un seul suffit.
      onPointerUp={(event) => event.pointerType === 'touch' && !(event.target as Element).closest('button') && restore()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <TitleBar
        options={{
          title,
          icon: hideTitleIcon ? undefined : icon,
          isActive: false,
          isMinimized: true,
          buttons: {
            minimize: { visible: true, enabled: true, action: restore },
            maximize: {
              visible: true,
              enabled: !fixedSize && Boolean(buttons?.maximize?.enabled),
              action: () => {
                restore();
                if (!isMaximized) toggleMaximizeWindow(id);
              },
            },
            close: { visible: true, enabled: buttons?.close?.enabled ?? true, action: buttons?.close?.action ?? (() => requestCloseWindow(id)) },
          },
        }}
      />
    </div>
  );
};

/** Les fenêtres réduites quand `explorer.exe` n'est pas là : il n'en reste que la barre de titre, posée sur le Bureau. */
export const MinimizedWindows: React.FC = () => {
  const windows = useWindowsStore((state) => state.windows);
  return minimizedWindows(windows).map((target) => <MinimizedWindow key={target.id} target={target} />);
};
