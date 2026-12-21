import React, { useState } from 'react';
import styles from './TaskbarButton.module.scss';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MenuItem } from '../MenuItem/MenuItem';
import { MenuSeparator } from '../MenuSeparator/MenuSeparator';
import { WindowInfo } from '@/common/types/window';
import { WindowControlIcon } from '../WindowControlIcon/WindowControlIcon';
import { useTranslation } from 'react-i18next';

interface TaskbarButtonProps {
  linkedWindow: WindowInfo;
}

export const TaskbarButton: React.FC<TaskbarButtonProps> = ({ linkedWindow }) => {
  const { t } = useTranslation('common', { keyPrefix: 'appContextMenu' });
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const { id, isMinimized, isMaximized, isActive, title } = linkedWindow;

  const canMaximize = !linkedWindow.fixedSize && !isMaximized && Boolean(linkedWindow.buttons?.maximize?.enabled);

  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    const store = useWindowsStore.getState();
    // Clic droit : la fenêtre passe au premier plan, sauf si elle est réduite.
    if (!isMinimized) store.bringToFront(id);
    setContextMenu({ x: event.clientX, y: event.clientY });
  };

  const restore = () => {
    const store = useWindowsStore.getState();
    if (isMinimized) store.restoreWindow(id);
    else store.toggleMaximizeWindow(id);
  };

  return (
    <>
      <button
        type="button"
        title={title}
        onContextMenu={handleContextMenu}
        onClick={() => useWindowsStore.getState().toggleMinimizeWindow(id)}
        className={`${styles.taskbarButton} ${isActive || contextMenu ? styles.active : ''}`}
        data-window-id={id}
        data-taskbar-button="true"
      >
        <span className={styles.taskbarButtonContent}>
          {linkedWindow.icon && <span className={styles.taskbarButtonIcon}>{linkedWindow.icon}</span>}
          <span className={styles.taskbarButtonContentLabel}>{title}</span>
        </span>
      </button>
      {contextMenu && (
        <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)}>
          <MenuItem
            label={t('restore')}
            disabled={!isMinimized && !isMaximized}
            onClick={restore}
            iconElement={<WindowControlIcon type="restore" />}
          />
          {/* Déplacer et Taille servaient à agir au clavier : la souris suffit ici. */}
          <MenuItem label={t('move')} disabled />
          <MenuItem label={t('size')} disabled />
          <MenuItem
            label={t('minimize')}
            disabled={isMinimized}
            onClick={() => useWindowsStore.getState().toggleMinimizeWindow(id, true)}
            iconElement={<WindowControlIcon type="minimize" />}
          />
          <MenuItem
            label={t('maximize')}
            disabled={!canMaximize}
            onClick={() => {
              const store = useWindowsStore.getState();
              if (isMinimized) store.restoreWindow(id);
              store.toggleMaximizeWindow(id);
            }}
            iconElement={<WindowControlIcon type="maximize" />}
          />
          <MenuSeparator />
          <MenuItem
            label={t('close')}
            primary
            onClick={() => useWindowsStore.getState().requestCloseWindow(id)}
            iconElement={<WindowControlIcon type="close" />}
          />
        </ContextMenu>
      )}
    </>
  );
};
