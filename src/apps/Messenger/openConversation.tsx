import { useAppsStore } from '@/common/stores/appsStore';
import { Friend, FRIENDS } from '@/common/stores/contactsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import i18n from '@/i18n';
import MessengerIcon from '@/assets/icons/messenger.svg';
import { ConversationWindow } from './components/Conversation';
import { setActivityCheck } from './messengerStore';

const messengerPid = (): string | undefined => useAppsStore.getState().getInstancesByAppId('msmsgs.exe')[0]?.pid;
const windowOf = (pid: string, friend: Friend): string => getWindowIdForInstance(pid, `conversation-${friend}`);

setActivityCheck((friend) => {
  const pid = messengerPid();
  return Boolean(pid && useWindowsStore.getState().windows.some(({ id, isActive }) => isActive && id === windowOf(pid, friend)));
});

/** Ouvre la fenêtre de conversation d'un ami, ou la ramène devant. */
export const openConversation = (friend: Friend): void => {
  const pid = messengerPid();
  if (!pid) return;
  const windowId = windowOf(pid, friend);
  const windows = useWindowsStore.getState();
  if (windows.windows.some(({ id }) => id === windowId)) {
    windows.restoreWindow(windowId);
    return;
  }
  windows.openWindow(
    windowId,
    pid,
    `${i18n.t(`contacts.${friend}`)} <${FRIENDS[friend]}> - ${i18n.t('Messenger:conversation')}`,
    <ConversationWindow windowId={windowId} friend={friend} />,
    <img src={MessengerIcon} alt="" />,
    { size: { width: 480, height: 400 } }
  );
};
