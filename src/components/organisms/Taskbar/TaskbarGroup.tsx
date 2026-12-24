import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from '@/components/atoms/TaskbarButton/TaskbarButton.module.scss';

import { getAppById, getAppName } from '@/apps/registry';
import { useWindowsStore } from '@/common/stores/windowsStore';
import type { WindowInfo } from '@/common/types/window';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';

interface TaskbarGroupProps {
  appId: string;
  windows: WindowInfo[];
}

/** Bouton commun aux fenêtres d'une même application, quand la place manque. */
export const TaskbarGroup: React.FC<TaskbarGroupProps> = ({ appId, windows }) => {
  const { t } = useTranslation('common', { keyPrefix: 'taskbar' });
  const [menu, setMenu] = useState<{ x: number; y: number; isContext: boolean } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const app = getAppById(appId);

  const show = (window: WindowInfo) => useWindowsStore.getState().restoreWindow(window.id);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        className={`${styles.taskbarButton} ${menu || windows.some((window) => window.isActive) ? styles.active : ''}`}
        data-popup=""
        data-window-group={windows.map((window) => window.id).join(' ')}
        onClick={() => {
          const { left, top } = buttonRef.current!.getBoundingClientRect();
          setMenu(menu ? null : { x: left, y: top, isContext: false });
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setMenu({ x: event.clientX, y: event.clientY, isContext: true });
        }}
      >
        <span className={styles.taskbarButtonContent}>
          <span className={styles.taskbarButtonIcon}>
            {app ? <img src={app.icons.xsmall} alt="" /> : windows[0].icon}
          </span>
          <span className={styles.taskbarButtonCount}>{windows.length}</span>
          <span className={styles.taskbarButtonContentLabel}>{app ? getAppName(app) : windows[0].title}</span>
          <span className={styles.taskbarButtonArrow} />
        </span>
      </button>
      {menu && !menu.isContext && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          {windows.map((window) => (
            <MenuItem key={window.id} label={window.title} iconElement={window.icon} onClick={() => show(window)} />
          ))}
        </ContextMenu>
      )}
      {menu?.isContext && (
        <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}>
          <MenuItem
            label={t('minimizeGroup')}
            onClick={() => windows.forEach((window) => useWindowsStore.getState().toggleMinimizeWindow(window.id, true))}
          />
          <MenuItem
            label={t('closeGroup')}
            onClick={() => windows.forEach((window) => useWindowsStore.getState().requestCloseWindow(window.id))}
          />
        </ContextMenu>
      )}
    </>
  );
};
