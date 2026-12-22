import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './mainWindow.module.scss';

import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { openRunDialog } from '@/components/organisms/RunDialog/openRunDialog';
import { useSystemStore } from '@/common/stores/systemStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';

import { TaskManagerApplicationsTab } from './Tabs/ApplicationsTab';
import { TaskManagerProcessesTab } from './Tabs/ProcessesTab';
import { TaskManagerPerformanceTab } from './Tabs/PerformanceTab';
import { TaskManagerNetworkTab } from './Tabs/NetworkTab';
import { TaskManagerUsersTab } from './Tabs/UsersTab';
import { AboutDialog, SelectColumnsDialog } from './dialogs/TaskManagerDialogs';

import {
  getRefreshIntervalMs,
  RefreshRate,
  TAB_APPLICATIONS,
  TAB_PROCESSES,
  TaskManagerOptions,
  useTaskManagerStore,
} from '../stores/taskManagerStore';
import { formatMo } from '../utils/processMetrics';

interface TaskManagerMainWindowProps {
  taskManagerWindowId: string;
}

const OPTIONS: (keyof TaskManagerOptions)[] = ['alwaysOnTop', 'minimizeOnUse', 'hideWhenMinimized'];
const REFRESH_RATES: RefreshRate[] = ['high', 'normal', 'low', 'paused'];

export const TaskManagerMainWindow: React.FC<TaskManagerMainWindowProps> = ({ taskManagerWindowId }) => {
  const { t } = useTranslation('TaskManager');
  const { metrics, refreshRate, activeTabIndex, options, setRefreshRate, setActiveTabIndex, toggleOption, tick } =
    useTaskManagerStore();
  const { requestLogoff, requestRestart, requestShutdown } = useSystemStore.getState();
  const userName = useCurrentUser()?.name ?? '';
  const [activeDialog, setActiveDialog] = useState<'about' | 'columns' | null>(null);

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

  const minimizeAll = () => {
    const { windows, toggleMinimizeWindow } = useWindowsStore.getState();
    windows.filter(({ id }) => id !== taskManagerWindowId).forEach(({ id }) => toggleMinimizeWindow(id, true));
  };

  return (
    <>
      <WindowToolbar>
        <WindowToolbarMenuButton label={t('menu.file.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.file.newTask')} onClick={openRunDialog} />
            <MenuSeparator />
            <MenuItem
              label={t('menu.file.exit')}
              onClick={() => useWindowsStore.getState().requestCloseWindow(taskManagerWindowId)}
            />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.options.label')}>
          <FloatingMenu>
            {OPTIONS.map((option) => (
              <MenuItem
                key={option}
                label={t(`menu.options.${option}`)}
                mark={options[option] && 'check'}
                onClick={() => toggleOption(option)}
              />
            ))}
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('menu.view.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.view.refreshNow')} onClick={tick} />
            <MenuItem label={t('menu.view.updateSpeed')}>
              <FloatingMenu>
                {REFRESH_RATES.map((rate) => (
                  <MenuItem
                    key={rate}
                    label={t(`menu.view.speed.${rate}`)}
                    mark={refreshRate === rate && 'bullet'}
                    onClick={() => setRefreshRate(rate)}
                  />
                ))}
              </FloatingMenu>
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              label={t('menu.view.selectColumns')}
              disabled={activeTabIndex !== TAB_PROCESSES}
              onClick={() => setActiveDialog('columns')}
            />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        {activeTabIndex === TAB_APPLICATIONS && (
          <WindowToolbarMenuButton label={t('menu.windows.label')}>
            <FloatingMenu>
              <MenuItem label={t('menu.windows.horizontal')} onClick={() => useWindowsStore.getState().arrange('horizontal')} />
              <MenuItem label={t('menu.windows.vertical')} onClick={() => useWindowsStore.getState().arrange('vertical')} />
              <MenuItem label={t('applications.minimize')} onClick={minimizeAll} />
              <MenuItem label={t('menu.windows.cascade')} onClick={() => useWindowsStore.getState().arrange('cascade')} />
            </FloatingMenu>
          </WindowToolbarMenuButton>
        )}
        <WindowToolbarMenuButton label={t('menu.shutDown.label')}>
          <FloatingMenu>
            <MenuItem label={t('menu.shutDown.standBy')} disabled />
            <MenuItem label={t('menu.shutDown.hibernate')} disabled />
            <MenuItem label={t('menu.shutDown.turnOff')} onClick={requestShutdown} />
            <MenuItem label={t('menu.shutDown.restart')} onClick={requestRestart} />
            <MenuItem label={t('menu.shutDown.logOff', { name: userName })} onClick={requestLogoff} />
            <MenuItem
              label={t('menu.shutDown.switchUser')}
              info={t('menu.shutDown.switchUserKey')}
              disabled
            />
          </FloatingMenu>
        </WindowToolbarMenuButton>
        <WindowToolbarMenuButton label={t('common:helpMenu')}>
          <FloatingMenu>
            <MenuItem label={t('menu.help.topics')} onClick={() => openHelp('taskmgr')} />
            <MenuSeparator />
            <MenuItem label={t('menu.help.about')} onClick={() => setActiveDialog('about')} />
          </FloatingMenu>
        </WindowToolbarMenuButton>
      </WindowToolbar>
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
        <AboutDialog windowId={taskManagerWindowId} onClose={() => setActiveDialog(null)} />
      )}
      {activeDialog === 'columns' && (
        <SelectColumnsDialog windowId={taskManagerWindowId} onClose={() => setActiveDialog(null)} />
      )}
    </>
  );
};
