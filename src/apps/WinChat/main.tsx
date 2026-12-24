import { singleWindowApp } from '@/apps/singleWindowApp';
import { WinChatMainWindow } from './components/MainWindow';
import { hangUp } from './conversation';

const app = singleWindowApp(WinChatMainWindow);

/** « Conversation » (`winchat.exe`) ; fermer la fenêtre raccroche. */
export const WinChatApp: typeof app = {
  ...app,
  init(pid, args) {
    return { ...app.init.call(this, pid, args), killInstance: hangUp };
  },
};
