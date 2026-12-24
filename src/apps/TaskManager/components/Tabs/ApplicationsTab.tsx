import React, { useMemo, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import styles from './tabs.module.scss';

import { WindowInfo } from '@/common/types/window';
import { useProcessesStore } from '@/common/stores/processesStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { openRunDialog } from '@/components/organisms/RunDialog/openRunDialog';
import { useTaskManagerStore } from '../../stores/taskManagerStore';
import { taskCommands } from '../taskCommands';
import { TabTable } from './TabTable';

interface TaskManagerApplicationsTabProps {
  taskManagerWindowId: string;
}

const columnHelper = createColumnHelper<WindowInfo>();

export const TaskManagerApplicationsTab: React.FC<TaskManagerApplicationsTabProps> = ({ taskManagerWindowId }) => {
  const { t } = useTranslation('TaskManager');
  const windows = useWindowsStore((state) => state.windows);
  const processes = useProcessesStore((state) => state.processes);
  const selectedId = useTaskManagerStore((state) => state.selectedTaskId);
  const setSelectedId = useTaskManagerStore((state) => state.selectTask);
  const taskView = useTaskManagerStore((state) => state.taskView);
  const [areaMenu, setAreaMenu] = useState<{ x: number; y: number } | null>(null);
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
            <span>{processes[info.row.original.appPid]?.title ?? info.getValue()}</span>
          </div>
        ),
        size: 243,
      }),
      columnHelper.display({
        id: 'state',
        header: t('applications.status'),
        cell: (info) => t(processes[info.row.original.appPid]?.isHung ? 'applications.hung' : 'applications.running'),
        size: 101,
      }),
    ],
    [t, processes]
  );

  const commands = taskCommands(taskManagerWindowId);
  const switchTo = (target: WindowInfo) => commands.switchTo(target.id);

  const endTask = (target: WindowInfo) => useWindowsStore.getState().requestCloseWindow(target.id);

  const target = contextMenu?.target;
  const openMenu = (event: React.MouseEvent, window: WindowInfo) => {
    event.stopPropagation();
    setSelectedId(window.id);
    setContextMenu({ x: event.clientX, y: event.clientY, target: window });
  };

  return (
    <div
      className={styles.tabContent}
      onContextMenu={(event) => {
        event.preventDefault();
        setAreaMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      {taskView !== 'details' && (
        <div
          role="listbox"
          aria-label={t('tabs.applications')}
          className={`${styles.tableContainer} ${styles.icons}`}
          data-view={taskView}
          onMouseDown={() => setSelectedId(null)}
        >
          {applications.map((window) => (
            <div
              key={window.id}
              role="option"
              aria-selected={window.id === selectedId}
              className={styles.task}
              onMouseDown={(event) => {
                event.stopPropagation();
                setSelectedId(window.id);
              }}
              onDoubleClick={() => switchTo(window)}
              onContextMenu={(event) => {
                event.preventDefault();
                openMenu(event, window);
              }}
            >
              {window.icon}
              <span>{window.title}</span>
            </div>
          ))}
        </div>
      )}
      {taskView === 'details' && <TabTable
        className={`${styles.tableContainer} ${styles.nameOnly}`}
        data={applications}
        columns={columns}
        getRowId={(window) => window.id}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onRowDoubleClick={switchTo}
        onRowContextMenu={openMenu}
      />}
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
          <MenuItem label={t('applications.bringToFront')} onClick={commands.bringToFront} />
          <MenuSeparator />
          <MenuItem
            label={t('applications.minimize')}
            disabled={target.isMinimized || !target.buttons?.minimize?.enabled}
            onClick={commands.minimize}
          />
          <MenuItem
            label={t('applications.maximize')}
            disabled={target.isMaximized || target.fixedSize || !target.buttons?.maximize?.enabled}
            onClick={commands.maximize}
          />
          <MenuItem label={t('menu.windows.cascade')} onClick={() => commands.arrange('cascade')} />
          <MenuItem label={t('menu.windows.horizontal')} onClick={() => commands.arrange('horizontal')} />
          <MenuItem label={t('menu.windows.vertical')} onClick={() => commands.arrange('vertical')} />
          <MenuSeparator />
          <MenuItem label={t('applications.endTask')} onClick={() => endTask(target)} />
          <MenuItem
            label={t('applications.goToProcess')}
            onClick={() => useTaskManagerStore.getState().goToProcess(target.appPid)}
          />
        </ContextMenu>
      )}
      {areaMenu && (
        <ContextMenu x={areaMenu.x} y={areaMenu.y} onClose={() => setAreaMenu(null)}>
          <MenuItem label={t('menu.file.newTask')} onClick={openRunDialog} />
          <MenuSeparator />
          {(['large', 'small', 'details'] as const).map((view) => (
            <MenuItem
              key={view}
              label={t(`menu.view.${view}`)}
              mark={taskView === view && 'bullet'}
              onClick={() => useTaskManagerStore.getState().setTaskView(view)}
            />
          ))}
        </ContextMenu>
      )}
    </div>
  );
};
