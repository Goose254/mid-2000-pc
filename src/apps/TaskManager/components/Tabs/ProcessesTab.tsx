import React, { useEffect, useMemo, useState } from 'react';
import { createColumnHelper } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import styles from './tabs.module.scss';

import { endShell } from '@/common/shell';
import { useAppsStore } from '@/common/stores/appsStore';
import { SHELL_PID } from '@/common/stores/shellStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { Button } from '@/components/atoms/Button/Button';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { Priority, ProcessColumn, useTaskManagerStore } from '../../stores/taskManagerStore';
import { formatCpu, formatCpuTime, formatKo, formatNumber, IDLE_PID, ProcessMetric } from '../../utils/processMetrics';
import { AffinityDialog } from '../dialogs/TaskManagerDialogs';
import { TabTable } from './TabTable';

interface ProcessesTabProps {
  taskManagerWindowId: string;
}

const PRIORITIES: Priority[] = ['realtime', 'high', 'aboveNormal', 'normal', 'belowNormal', 'low'];

type NumericField = 'displayPid' | Exclude<ProcessColumn, 'pid' | 'userName' | 'sessionId' | 'priority'>;

/** Colonnes de nombres : champ affiché, mise en forme et largeur. */
const NUMERIC_COLUMNS: Partial<
  Record<ProcessColumn, { field: NumericField; format: (value: number) => string; size: number }>
> = {
  pid: { field: 'displayPid', format: String, size: 55 },
  cpu: { field: 'cpu', format: formatCpu, size: 72 },
  cpuTime: { field: 'cpuTime', format: formatCpuTime, size: 100 },
  memoryKo: { field: 'memoryKo', format: formatKo, size: 90 },
  peakMemoryKo: { field: 'peakMemoryKo', format: formatKo, size: 115 },
  memoryDeltaKo: { field: 'memoryDeltaKo', format: formatKo, size: 90 },
  pageFaults: { field: 'pageFaults', format: formatNumber, size: 95 },
  virtualMemoryKo: { field: 'virtualMemoryKo', format: formatKo, size: 90 },
  handles: { field: 'handles', format: formatNumber, size: 60 },
  threads: { field: 'threads', format: formatNumber, size: 60 },
  pageFaultsDelta: { field: 'pageFaultsDelta', format: formatNumber, size: 75 },
  pagedPoolKo: { field: 'pagedPoolKo', format: formatKo, size: 95 },
  nonPagedPoolKo: { field: 'nonPagedPoolKo', format: formatKo, size: 80 },
  userObjects: { field: 'userObjects', format: formatNumber, size: 80 },
  gdiObjects: { field: 'gdiObjects', format: formatNumber, size: 70 },
  ioReads: { field: 'ioReads', format: formatNumber, size: 80 },
  ioReadBytes: { field: 'ioReadBytes', format: formatNumber, size: 125 },
  ioWrites: { field: 'ioWrites', format: formatNumber, size: 85 },
  ioWriteBytes: { field: 'ioWriteBytes', format: formatNumber, size: 125 },
  ioOther: { field: 'ioOther', format: formatNumber, size: 75 },
  ioOtherBytes: { field: 'ioOtherBytes', format: formatNumber, size: 125 },
};

const columnHelper = createColumnHelper<ProcessMetric>();

export const TaskManagerProcessesTab: React.FC<ProcessesTabProps> = ({ taskManagerWindowId }) => {
  const { t } = useTranslation('TaskManager');
  const { t: tCommon } = useTranslation();
  const processes = useTaskManagerStore((state) => state.metrics.processes);
  const priorities = useTaskManagerStore((state) => state.priorities);
  const visibleColumns = useTaskManagerStore((state) => state.columns);
  const processToSelect = useTaskManagerStore((state) => state.processToSelect);
  const { setPriority, terminateProcess, tick, clearProcessToSelect } = useTaskManagerStore.getState();
  const userName = useCurrentUser()?.name ?? tCommon('startMenu.defaultUser');

  const [selectedPid, setSelectedPid] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; pid: string } | null>(null);
  const [message, setMessage] = useState<{ kind: 'warning' | 'denied' | 'priority'; target: ProcessMetric; priority?: Priority } | null>(null);
  const [isAffinityOpen, setIsAffinityOpen] = useState(false);

  const selected = processes.find((process) => process.pid === selectedPid);
  const contextProcess = processes.find((process) => process.pid === contextMenu?.pid);

  const columns = useMemo(() => {
    const header = (column: string) => t(`columns.header.${column}`);
    return [
      columnHelper.accessor((process) => (process.pid === IDLE_PID ? t('processes.idle') : process.imageName), {
        id: 'imageName',
        header: header('imageName'),
        size: 130,
      }),
      ...visibleColumns.map((column) => {
        const numeric = NUMERIC_COLUMNS[column];
        if (numeric) {
          return columnHelper.accessor(numeric.field, {
            id: column,
            header: header(column),
            cell: (info) => <div className={styles.numberCell}>{numeric.format(info.getValue())}</div>,
            size: numeric.size,
          });
        }
        if (column === 'priority') {
          return columnHelper.accessor(({ pid }) => (pid === IDLE_PID ? t('processes.notApplicable') : t(`processes.priority.${priorities[pid] ?? 'normal'}`)), {
            id: column,
            header: header(column),
            size: 130,
          });
        }
        return column === 'sessionId'
          ? columnHelper.display({
              id: column,
              header: header(column),
              cell: () => <div className={styles.numberCell}>0</div>,
              size: 80,
            })
          : columnHelper.accessor(
              (process) => (process.account === 'user' ? userName : t(`processes.account.${process.account}`)),
              { id: column, header: header(column), size: 115 }
            );
      }),
    ];
  }, [t, visibleColumns, userName, priorities]);

  // « Aller au processus », demandé depuis l'onglet Applications.
  useEffect(() => {
    if (!processToSelect) return;
    setSelectedPid(processToSelect);
    clearProcessToSelect();
  }, [processToSelect, clearProcessToSelect]);

  /** Selon le processus : refus, écran bleu, ou avertissement avant de terminer. */
  const requestTerminate = (target: ProcessMetric) => {
    if (target.category === 'protected') setMessage({ kind: 'denied', target });
    else if (target.category === 'fatal') useSystemStore.getState().triggerBsod(target.imageName);
    else setMessage({ kind: 'warning', target });
  };

  const terminate = (target: ProcessMetric) => {
    // Contrairement à « Fin de tâche », l'application n'a pas son mot à dire :
    // `killInstance` ferme ses fenêtres sans passer par `beforeClose`.
    const apps = useAppsStore.getState();
    if (target.pid === SHELL_PID) endShell();
    else if (apps.instances.some((instance) => instance.pid === target.pid)) apps.killInstance(target.pid);
    else terminateProcess(target.pid);
    tick();
  };

  const closeMessage = () => setMessage(null);

  return (
    <div className={styles.tabContent}>
      <TabTable
        data={processes}
        columns={columns}
        getRowId={(process) => process.pid}
        selectedId={selectedPid}
        onSelect={setSelectedPid}
        onRowContextMenu={(event, process) =>
{
          setSelectedPid(process.pid);
          setContextMenu({ x: event.clientX, y: event.clientY, pid: process.pid });
        }}
      />
      <div className={styles.buttons}>
        <Button disabled={!selected} onClick={() => selected && requestTerminate(selected)}>
          {t('processes.end')}
        </Button>
      </div>

      {contextMenu && contextProcess && (
        <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)}>
          <MenuItem label={t('processes.end')} onClick={() => requestTerminate(contextProcess)} />
          <MenuItem label={t('processes.endTree')} onClick={() => requestTerminate(contextProcess)} />
          <MenuItem label={t('processes.debug')} disabled />
          <MenuSeparator />
          <MenuItem label={t('processes.setPriority')}>
            <FloatingMenu>
              {PRIORITIES.map((priority) => (
                <MenuItem
                  key={priority}
                  label={t(`processes.priority.${priority}`)}
                  mark={(priorities[contextProcess.pid] ?? 'normal') === priority && 'bullet'}
                  onClick={() => setMessage({ kind: 'priority', target: contextProcess, priority })}
                />
              ))}
            </FloatingMenu>
          </MenuItem>
          <MenuItem
            label={t('processes.setAffinity')}
            onClick={() => setIsAffinityOpen(true)}
          />
        </ContextMenu>
      )}

      {message?.kind === 'warning' && (
        <MessageBox
          windowId={taskManagerWindowId}
          title={t('warning.title')}
          icon="warning"
          message={t('warning.message')}
          confirmLabel={tCommon('dialog.yes')}
          cancelLabel={tCommon('dialog.no')}
          onConfirm={() => {
            closeMessage();
            terminate(message.target);
          }}
          onCancel={closeMessage}
        />
      )}
      {message?.kind === 'denied' && (
        <MessageBox
          windowId={taskManagerWindowId}
          title={t('denied.title')}
          icon="error"
          message={t('denied.message')}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={closeMessage}
        />
      )}
      {message?.kind === 'priority' && message.priority && (
        <MessageBox
          windowId={taskManagerWindowId}
          title={t('warning.title')}
          icon="warning"
          message={t('warning.priority')}
          confirmLabel={tCommon('dialog.yes')}
          cancelLabel={tCommon('dialog.no')}
          onConfirm={() => {
            closeMessage();
            setPriority(message.target.pid, message.priority!);
          }}
          onCancel={closeMessage}
        />
      )}
      {isAffinityOpen && <AffinityDialog windowId={taskManagerWindowId} onClose={() => setIsAffinityOpen(false)} />}
    </div>
  );
};
