import React from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './messenger.module.scss';

import { useAppsStore } from '@/common/stores/appsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { TrayIcon } from '@/components/organisms/Taskbar/TrayIcon';
import MessengerIcon from '@/assets/icons/messenger.svg';
import OfflineIcon from '@/assets/icons/status-offline.svg';
import { useMessengerStore } from '../messengerStore';
import { openConversation } from '../openConversation';

interface MessengerTrayProps {
  windowId: string;
  pid: string;
  onOpen?: () => void;
}

/** Icône près de l'horloge, et l'annonce qui monte au-dessus : « Sophie vient de se connecter ». */
export const MessengerTray: React.FC<MessengerTrayProps> = ({ pid, onOpen = () => undefined }) => {
  const { t } = useTranslation('Messenger');
  const { t: tContact } = useTranslation('common', { keyPrefix: 'contacts' });
  const { status, toast, signIn, signOut, closeToast } = useMessengerStore();
  const isConnected = status !== null && status !== 'connecting';
  return (
    <>
      <TrayIcon
        id="messenger"
        icon={isConnected ? MessengerIcon : OfflineIcon}
        title={`Windows Messenger - ${isConnected ? t(`status.${status}`) : t('notConnected')}`}
        onOpen={onOpen}
        menu={
          <>
            <MenuItem label={t('menu.open')} primary onClick={onOpen} />
            {status === null ? <MenuItem label={t('menu.signIn')} onClick={signIn} /> : <MenuItem label={t('menu.signOut')} onClick={signOut} />}
            <MenuSeparator />
            <MenuItem label={t('menu.exit')} onClick={() => useAppsStore.getState().killInstance(pid)} />
          </>
        }
      />
      {toast &&
        createPortal(
          <div key={`${toast.friend}-${toast.kind}-${toast.text}`} className={styles.toast} role="status">
            <div>
              <img src={MessengerIcon} alt="" />
              Windows Messenger
              <button type="button" aria-label={t('menu.close')} onClick={closeToast}>
                ×
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                closeToast();
                openConversation(toast.friend);
              }}
            >
              {t(`toast.${toast.kind}`, { name: tContact(toast.friend) })}
              {toast.text && <span>{toast.text}</span>}
            </button>
          </div>,
          document.getElementById('root') ?? document.body
        )}
    </>
  );
};
