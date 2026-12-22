import React, { useMemo, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import styles from './tabs.module.scss';

import { WindowInfo } from '@/common/types/window';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { openRunDialog } from '@/components/organisms/RunDialog/openRunDialog';
import { useTaskManagerStore } from '../../stores/taskManagerStore';
import { TabTable } from './TabTable';

interface TaskManagerApplicationsTabProps {
  taskManagerWindowId: string;
}

const columnHelper = createColumnHelper<WindowInfo>();

export const TaskManagerApplicationsTab: React.FC<TaskManagerApplicationsTabProps> = ({ taskManagerWindowId }) => {
  const { t } = useTranslation('TaskManager');
  const windows = useWindowsStore((state) => state.windows);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; target: WindowInfo } | null>(null);

  const applications = useMemo(
    () => windows.filter((window) => window.id !== taskManagerWindowId),
    [windows, taskManagerWindowId]
  );
  const selected = applications.find((window) => window.id === selectedId);

  const columns = useMemo(
    () => [
      columnHelper.accessor('title', {
        header: t('applications.task'),
        cell: (info) => (
          <div className={styles.taskCell}>
            {info.row.original.icon}
            <span>{info.getValue()}</span>
          </div>
        ),
        size: 254,
      }),
      columnHelper.display({
        id: 'state',
        header: t('applications.status'),
        cell: () => t('applications.running'),
        size: 104,
      }),
    ],
    [t]
  );

  const switchTo = (target: WindowInfo) => {
    const store = useWindowsStore.getState();
    if (useTaskManagerStore.getState().options.minimizeOnUse) store.toggleMinimizeWindow(taskManagerWindowId, true);
    store.restoreWindow(target.id);
  };

  const endTask = (target: WindowInfo) => useWindowsStore.getState().requestCloseWindow(target.id);

  const target = contextMenu?.target;

  return (
    <div className={styles.tabContent}>
      <TabTable
        className={`${styles.tableContainer} ${styles.nameOnly}`}
        data={applications}
        columns={columns}
        getRowId={(window) => window.id}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onRowDoubleClick={switchTo}
        onRowContextMenu={(event, window) => setContextMenu({ x: event.clientX, y: event.clientY, target: window })}
      />
      <div className={styles.buttons}>
        <Button disabled={!selected} onClick={() => selected && endTask(selected)}>
          {t('applications.endTask')}
        </Button>
        <Button disabled={!selected} onClick={() => selected && switchTo(selected)}>
          {t('applications.switchTo')}
        </Button>
        <Button onClick={openRunDialog}>{t('applications.newTask')}</Button>
      </div>

      {contextMenu && target && (
        <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)}>
          <MenuItem label={t('applications.switchTo')} primary onClick={() => switchTo(target)} />
          <MenuItem
            label={t('applications.bringToFront')}
            onClick={() => useWindowsStore.getState().restoreWindow(target.id)}
          />
          <MenuItem
            label={t('applications.minimize')}
            disabled={target.isMinimized || !target.buttons?.minimize?.enabled}
            onClick={() => useWindowsStore.getState().toggleMinimizeWindow(target.id, true)}
          />
          <MenuItem
            label={t('applications.maximize')}
            disabled={target.isMaximized || target.fixedSize || !target.buttons?.maximize?.enabled}
            onClick={() => {
              useWindowsStore.getState().restoreWindow(target.id);
              useWindowsStore.getState().toggleMaximizeWindow(target.id);
            }}
          />
          <MenuSeparator />
          <MenuItem label={t('applications.endTask')} onClick={() => endTask(target)} />
          <MenuItem
            label={t('applications.goToProcess')}
            onClick={() => useTaskManagerStore.getState().goToProcess(target.appPid)}
          />
        </ContextMenu>
      )}
    </div>
  );
};
