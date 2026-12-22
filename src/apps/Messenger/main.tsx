import type { AppImplementation, AppInstanceControl } from '@/common/types/appTemplate';
import { useTaskbarStore } from '@/common/stores/taskbarStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { getAppName } from '@/apps/registry';
import { MessengerMainWindow } from './components/MainWindow';
import { MessengerTray } from './components/MessengerTray';
import { useMessengerSettings, useMessengerStore } from './messengerStore';

/** Windows Messenger (`msmsgs.exe`) : il reste dans la zone de notification quand sa fenêtre se ferme. */
export const MessengerApp: AppImplementation<{ windowId: string; pid: string }> = {
  MainWindow: MessengerMainWindow,
  TaskbarIcon: MessengerTray,
  init: function (pid): AppInstanceControl {
    const windowId = getWindowIdForInstance(pid, 'main');
    const { MainWindow } = this;
    const open = () =>
      useWindowsStore.getState().openWindow(windowId, pid, getAppName(this), <MainWindow windowId={windowId} pid={pid} />, <img src={this.icons.xsmall} alt="" />, {
        size: this.defaultWindowSize,
      });
    open();
    useTaskbarStore.getState().addToolIcon(pid, <MessengerTray windowId={windowId} pid={pid} onOpen={open} />);
    if (useMessengerSettings.getState().settings.signsIn) useMessengerStore.getState().signIn();
    return {
      killInstance: () => {
        useMessengerStore.getState().signOut();
        useTaskbarStore.getState().removeToolIcon(pid);
      },
      reopen: open,
      staysInTray: true,
    };
  },
};
