import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import MessageIcon from '@/assets/icons/mail-unread.png';
import { Compose } from './components/Compose';
import { ReadMessage } from './components/ReadMessage';
import type { Draft, Message } from './mailStore';

let count = 0;

/** Ouvre la fenêtre d'un nouveau message, d'une réponse ou d'un brouillon. */
export const openMail = (pid: string, draft: Partial<Draft>, draftId?: string): void => {
  const windowId = getWindowIdForInstance(pid, `compose-${draftId ?? count++}`);
  useWindowsStore
    .getState()
    .openWindow(windowId, pid, draft.subject || '', <Compose windowId={windowId} draft={draft} draftId={draftId} />, <img src={MessageIcon} alt="" />, {
      size: { width: 600, height: 440 },
    });
};

/** Ouvre un message reçu dans sa propre fenêtre. */
export const readMail = (pid: string, message: Message): void => {
  const windowId = getWindowIdForInstance(pid, `message-${message.id}`);
  useWindowsStore
    .getState()
    .openWindow(windowId, pid, message.subject, <ReadMessage windowId={windowId} pid={pid} id={message.id} />, <img src={MessageIcon} alt="" />, {
      size: { width: 600, height: 440 },
    });
};
