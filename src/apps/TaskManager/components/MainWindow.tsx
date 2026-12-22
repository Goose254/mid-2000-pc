import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './mainWindow.module.scss';

import taskManagerIcon from '@/assets/icons/task-manager.svg';

import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { openRunDialog } from '@/components/organisms/RunDialog/openRunDialog';
import { usePowerStore } from '@/common/stores/powerStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';

import { TaskManagerApplicationsTab } from './Tabs/ApplicationsTab';
import { TaskManagerProcessesTab } from './Tabs/ProcessesTab';
import { TaskManagerPerformanceTab } from './Tabs/PerformanceTab';
import { TaskManagerNetworkTab } from './Tabs/NetworkTab';
import { TaskManagerUsersTab } from './Tabs/UsersTab';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { NetworkColumnsDialog, SelectColumnsDialog, UserColumnsDialog } from './dialogs/TaskManagerDialogs';
import { taskCommands } from './taskCommands';

import {
  getRefreshIntervalMs,
  RefreshRate,
  TAB_APPLICATIONS,
  TAB_NETWORK,
  TAB_PERFORMANCE,
  TAB_PROCESSES,
  TAB_USERS,
  TaskManagerOptions,
  TaskView,
  useTaskManagerStore,
} from '../stores/taskManagerStore';
import { formatMo } from '../utils/processMetrics';

interface TaskManagerMainWindowProps {
  taskManagerWindowId: string;
}

const TASK_VIEWS: TaskView[] = ['large', 'small', 'details'];
const REFRESH_RATES: RefreshRate[] = ['high', 'normal', 'low', 'paused'];

export const TaskManagerMainWindow: React.FC<TaskManagerMainWindowProps> = ({ taskManagerWindowId }) => {
  const { t } = useTranslation('TaskManager');
  const { metrics, refreshRate, activeTabIndex, options, taskView, setRefreshRate, setActiveTabIndex, toggleOption, tick } =
    useTaskManagerStore();
  const selectedTaskId = useTaskManagerStore((state) => state.selectedTaskId);
  const canHibernate = usePowerStore((state) => state.settings.hibernation);
  const userName = useCurrentUser()?.name ?? '';
  const [activeDialog, setActiveDialog] = useState<'about' | 'columns' | null>(null);

  const closeDialog = () => setActiveDialog(null);

  // Un seul rythme d'actualisation pour la barre d'état et tous les onglets.
  useEffect(() => {
    tick();
    const intervalMs = getRefreshIntervalMs(refreshRate);
    if (intervalMs <= 0) return; // « En pause »
    const intervalId = setInterval(tick, intervalMs);
    return () => clearInterval(intervalId);
  }, [refreshRate, tick]);

  const { alwaysOnTop, hideWhenMinimized } = options;
  useEffect(() => {
    useWindowsStore.getState().updateWindow(taskManagerWindowId, { alwaysOnTop, hideWhenMinimized });
  }, [taskManagerWindowId, alwaysOnTop, hideWhenMinimized]);

  const option = (key: keyof TaskManagerOptions, info?: string): MenuEntry => ({
    label: t(key in { bytesSent: 0, bytesReceived: 0, bytesTotal: 0, kernelTimes: 0 } ? `menu.view.${key}` : `menu.options.${key}`),
    info,
    mark: options[key] && 'check',
    onClick: () => toggleOption(key),
  });

  const updateSpeed: (MenuEntry | null)[] = [
    { label: t('menu.view.refreshNow'), onClick: tick },
    {
      label: t('menu.view.updateSpeed'),
      items: REFRESH_RATES.map((rate) => ({
        label: t(`menu.view.speed.${rate}`),
        mark: refreshRate === rate && 'bullet',
        onClick: () => setRefreshRate(rate),
      })),
    },
    null,
  ];
  const selectColumns: MenuEntry = { label: t('menu.view.selectColumns'), onClick: () => setActiveDialog('columns') };

  // Chaque onglet a ses propres menus Options et Affichage.
  const tabOptions: Record<number, (MenuEntry | null)[]> = {
    [TAB_PROCESSES]: [option('show16Bit')],
    [TAB_NETWORK]: [
      null,
      option('networkAlwaysActive'),
      option('cumulative'),
      option('autoScale'),
      { label: t('menu.options.reset'), onClick: useTaskManagerStore.getState().resetNetwork },
      option('showScale'),
    ],
    [TAB_USERS]: [null, option('fullAccountName')],
  };
  const tabView: Record<number, (MenuEntry | null)[]> = {
    [TAB_APPLICATIONS]: TASK_VIEWS.map((view) => ({
      label: t(`menu.view.${view}`),
      mark: taskView === view && 'bullet',
      onClick: () => useTaskManagerStore.getState().setTaskView(view),
    })),
    [TAB_PROCESSES]: [selectColumns],
    [TAB_PERFORMANCE]: [
      {
        label: t('menu.view.cpuHistory'),
        items: [false, true].map((perCpu) => ({
          label: t(perCpu ? 'menu.view.graphPerCpu' : 'menu.view.oneGraph'),
          mark: options.graphPerCpu === perCpu && 'bullet',
          onClick: () => options.graphPerCpu !== perCpu && toggleOption('graphPerCpu'),
        })),
      },
      option('kernelTimes'),
    ],
    [TAB_NETWORK]: [
      {
        label: t('menu.view.networkHistory'),
        items: [
          option('bytesSent', t('menu.view.red')),
          option('bytesReceived', t('menu.view.yellow')),
          option('bytesTotal', t('menu.view.green')),
        ],
      },
      null,
      selectColumns,
    ],
    [TAB_USERS]: [selectColumns],
  };

  const commands = taskCommands(taskManagerWindowId);
  const system = useSystemStore.getState();
  const newTask: (MenuEntry | null)[] = [{ label: t('menu.file.newTask'), onClick: openRunDialog }, null];

  return (
    <>
      <MenuBar
        menus={[
          {
            label: t('menu.file.label'),
            items: [
              ...(activeTabIndex === TAB_NETWORK ? [] : newTask),
              { label: t('menu.file.exit'), onClick: () => useWindowsStore.getState().requestCloseWindow(taskManagerWindowId) },
            ],
          },
          {
            label: t('menu.options.label'),
            items: [option('alwaysOnTop'), option('minimizeOnUse'), option('hideWhenMinimized'), ...(tabOptions[activeTabIndex] ?? [])],
          },
          { label: t('menu.view.label'), items: [...updateSpeed, ...tabView[activeTabIndex]] },
          ...(activeTabIndex === TAB_APPLICATIONS
            ? [
                {
                  label: t('menu.windows.label'),
                  items: [
                    { label: t('menu.windows.horizontal'), onClick: () => commands.arrange('horizontal') },
                    { label: t('menu.windows.vertical'), onClick: () => commands.arrange('vertical') },
                    { label: t('menu.windows.minimize'), onClick: commands.minimize },
                    { label: t('menu.windows.maximize'), onClick: commands.maximize },
                    { label: t('menu.windows.cascade'), onClick: () => commands.arrange('cascade') },
                    { label: t('menu.windows.bringToFront'), disabled: !selectedTaskId, onClick: commands.bringToFront },
                  ],
                },
              ]
            : []),
          {
            label: t('menu.shutDown.label'),
            items: [
              { label: t('menu.shutDown.standBy'), onClick: () => system.setStandby(true) },
              { label: t('menu.shutDown.hibernate'), disabled: !canHibernate, onClick: () => system.setStandby(true, true) },
              { label: t('menu.shutDown.turnOff'), onClick: system.requestShutdown },
              { label: t('menu.shutDown.restart'), onClick: system.requestRestart },
              { label: t('menu.shutDown.logOff', { name: userName }), onClick: system.requestLogoff },
              { label: t('menu.shutDown.switchUser'), info: t('menu.shutDown.switchUserKey'), onClick: system.lock },
            ],
          },
          {
            label: t('common:helpMenu'),
            items: [
              { label: t('menu.help.topics'), onClick: () => openHelp('taskmgr') },
              null,
              { label: t('menu.help.about'), onClick: () => setActiveDialog('about') },
            ],
          },
        ]}
      />
      <Tabs
        className={`react-tabs ${styles.tabs}`}
        selectedIndex={activeTabIndex}
        onSelect={(index) => setActiveTabIndex(index)}
      >
        <TabList>
          <Tab>{t('tabs.applications')}</Tab>
          <Tab>{t('tabs.processes')}</Tab>
          <Tab>{t('tabs.performance')}</Tab>
          <Tab>{t('tabs.networking')}</Tab>
          <Tab>{t('tabs.users')}</Tab>
        </TabList>

        <TabPanel>
          <TaskManagerApplicationsTab taskManagerWindowId={taskManagerWindowId} />
        </TabPanel>
        <TabPanel>
          <TaskManagerProcessesTab taskManagerWindowId={taskManagerWindowId} />
        </TabPanel>
        <TabPanel>
          <TaskManagerPerformanceTab />
        </TabPanel>
        <TabPanel>
          <TaskManagerNetworkTab />
        </TabPanel>
        <TabPanel>
          <TaskManagerUsersTab taskManagerWindowId={taskManagerWindowId} />
        </TabPanel>
      </Tabs>
      <WindowStatusBar className={styles.status}>
        <StatusBarItem>{t('status.processes', { value: metrics.processCount })}</StatusBarItem>
        <StatusBarItem>{t('status.cpu', { value: metrics.cpuUsage })}</StatusBarItem>
        <StatusBarItem>
          {t('status.commit', { used: formatMo(metrics.commitTotalKo), limit: formatMo(metrics.commitLimitKo) })}
        </StatusBarItem>
      </WindowStatusBar>

      {activeDialog === 'about' && (
        <AboutDialog windowId={taskManagerWindowId} title={t('about.title')} program={t('about.name')} icon={taskManagerIcon} onClose={closeDialog} />
      )}
      {activeDialog === 'columns' && activeTabIndex === TAB_PROCESSES && (
        <SelectColumnsDialog windowId={taskManagerWindowId} onClose={closeDialog} />
      )}
      {activeDialog === 'columns' && activeTabIndex === TAB_NETWORK && (
        <NetworkColumnsDialog windowId={taskManagerWindowId} onClose={closeDialog} />
      )}
      {activeDialog === 'columns' && activeTabIndex === TAB_USERS && (
        <UserColumnsDialog windowId={taskManagerWindowId} onClose={closeDialog} />
      )}
    </>
  );
};
