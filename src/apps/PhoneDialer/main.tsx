import type { AppImplementation, AppInstanceControl } from '@/common/types/appTemplate';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { getAppName } from '@/apps/registry';
import { useCallStore } from './callStore';
import { DialerTray } from './components/DialerTray';
import { DialerMainWindow } from './components/MainWindow';

/** Numéroteur téléphonique (`dialer.exe`) : masqué, il reste dans la zone de notification. */
export const PhoneDialerApp: AppImplementation<{ windowId: string; pid: string }> = {
  MainWindow: DialerMainWindow,
  TaskbarIcon: DialerTray,
  init: function (pid): AppInstanceControl {
    const windowId = getWindowIdForInstance(pid, 'main');
    const { MainWindow } = this;
    const open = () =>
      useWindowsStore.getState().openWindow(windowId, pid, getAppName(this), <MainWindow windowId={windowId} pid={pid} />, <img src={this.icons.xsmall} alt="" />, {
        size: { width: 600, height: 400 },
      });
    open();
    useTaskbarStore.getState().addToolIcon(pid, <DialerTray windowId={windowId} pid={pid} onOpen={open} />);
    return {
      killInstance: () => {
        useCallStore.getState().hangUp();
        useCallStore.getState().clear();
        useTaskbarStore.getState().removeToolIcon(pid);
      },
      reopen: open,
      staysInTray: true,
    };
  },
};
