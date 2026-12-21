import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import TaskManager0Icon from '@/assets/windows-icons/taskmgr.exe_14_127.png';
import TaskManager9Icon from '@/assets/windows-icons/taskmgr.exe_14_128.png';
import TaskManager18Icon from '@/assets/windows-icons/taskmgr.exe_14_129.png';
import TaskManager27Icon from '@/assets/windows-icons/taskmgr.exe_14_130.png';
import TaskManager36Icon from '@/assets/windows-icons/taskmgr.exe_14_131.png';
import TaskManager45Icon from '@/assets/windows-icons/taskmgr.exe_14_132.png';
import TaskManager54Icon from '@/assets/windows-icons/taskmgr.exe_14_133.png';
import TaskManager63Icon from '@/assets/windows-icons/taskmgr.exe_14_134.png';
import TaskManager72Icon from '@/assets/windows-icons/taskmgr.exe_14_135.png';
import TaskManager81Icon from '@/assets/windows-icons/taskmgr.exe_14_136.png';
import TaskManager90Icon from '@/assets/windows-icons/taskmgr.exe_14_137.png';
import TaskManager100Icon from '@/assets/windows-icons/taskmgr.exe_14_138.png';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { useTaskManagerStore } from '../stores/taskManagerStore';

interface TaskManagerTaskbarIconProps {
  taskManagerWindowId: string;
}

/** Jauges de la zone de notification, de 0 à 100 % d'utilisation du processeur. */
const GAUGES = [
  TaskManager0Icon,
  TaskManager9Icon,
  TaskManager18Icon,
  TaskManager27Icon,
  TaskManager36Icon,
  TaskManager45Icon,
  TaskManager54Icon,
  TaskManager63Icon,
  TaskManager72Icon,
  TaskManager81Icon,
  TaskManager90Icon,
  TaskManager100Icon,
];

/** Icône de la zone de notification : jauge du processeur, double-clic pour restaurer. */
export const TaskManagerTaskbarIcon: React.FC<TaskManagerTaskbarIconProps> = ({ taskManagerWindowId }) => {
  const { t } = useTranslation('TaskManager');
  const cpuUsage = useTaskManagerStore((state) => state.metrics.cpuUsage);
  const alwaysOnTop = useTaskManagerStore((state) => state.options.alwaysOnTop);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const restore = () => useWindowsStore.getState().restoreWindow(taskManagerWindowId);

  return (
    <>
      <img
        src={GAUGES[Math.min(GAUGES.length - 1, Math.round((cpuUsage / 100) * (GAUGES.length - 1)))]}
        alt={t('tray.cpuUsage', { value: cpuUsage })}
        title={t('tray.cpuUsage', { value: cpuUsage })}
        onContextMenu={(event) => {
          event.preventDefault();
          setContextMenu({ x: event.clientX, y: event.clientY });
        }}
        onDoubleClick={restore}
      />
      {contextMenu && (
        <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)}>
          <MenuItem label={t('tray.restore')} primary onClick={restore} />
          <MenuItem
            label={t('tray.close')}
            onClick={() => useWindowsStore.getState().requestCloseWindow(taskManagerWindowId)}
          />
          <MenuSeparator />
          <MenuItem
            label={t('menu.options.alwaysOnTop')}
            mark={alwaysOnTop && 'check'}
            onClick={() => useTaskManagerStore.getState().toggleOption('alwaysOnTop')}
          />
        </ContextMenu>
      )}
    </>
  );
};
