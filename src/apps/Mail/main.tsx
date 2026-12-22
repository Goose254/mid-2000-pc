import type { AppImplementation, AppInstanceControl } from '@/common/types/appTemplate';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { getAppName } from '@/apps/registry';
import { singleWindowApp } from '@/apps/singleWindowApp';
import { AddressBookMainWindow } from './components/AddressBook';
import { MailMainWindow } from './components/MainWindow';
import { openMail } from './openMail';

export interface MailLaunchArgs {
  /** Ouvre un nouveau message à cette adresse (lien `mailto:`). */
  to?: string;
}

/** Outlook Express (`msimn.exe`) : chaque message s'ouvre dans sa propre fenêtre. */
export const OutlookExpressApp: AppImplementation<{ windowId: string; pid: string }, MailLaunchArgs> = {
  MainWindow: MailMainWindow,
  init: function (pid, args): AppInstanceControl {
    const windowId = getWindowIdForInstance(pid, 'main');
    const { MainWindow } = this;
    useWindowsStore
      .getState()
      .openWindow(windowId, pid, getAppName(this), <MainWindow windowId={windowId} pid={pid} />, <img src={this.icons.xsmall} alt="" />, {
        size: this.defaultWindowSize,
      });
    const compose = (next?: MailLaunchArgs) => next?.to && openMail(pid, { to: next.to });
    compose(args);
    return { killInstance: () => {}, reopen: (next) => compose(next as MailLaunchArgs) };
  },
};

/** Carnet d'adresses (`wab.exe`). */
export const AddressBookApp = singleWindowApp(AddressBookMainWindow);
