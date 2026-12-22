import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './mail.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import DeleteIcon from '@/assets/icons/mail-delete.svg';
import ForwardIcon from '@/assets/icons/mail-forward.svg';
import ReplyAllIcon from '@/assets/icons/mail-reply-all.svg';
import ReplyIcon from '@/assets/icons/mail-reply.svg';
import { answer, ReplyKind } from '../actions';
import { deleteMessages, updateMessages, useMailStore } from '../mailStore';
import { MessageView } from './MessageView';
import { ToolButton } from './ToolButton';

/** Fenêtre d'un message reçu ou envoyé. */
export const ReadMessage: React.FC<{ windowId: string; pid: string; id: string }> = ({ windowId, pid, id }) => {
  const { t } = useTranslation('Mail');
  const message = useMailStore((state) => state.settings.messages.find((other) => other.id === id));
  useEffect(() => updateMessages([id], { isRead: true }), [id]);
  if (!message) return null;

  const close = () => useWindowsStore.getState().closeWindow(windowId);
  const remove = () => {
    deleteMessages([id]);
    close();
  };
  const respond = (kind: ReplyKind) => () => {
    answer(pid, message, kind);
    close();
  };
  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          { label: t('menu.file'), items: [{ label: t('menu.delete'), onClick: remove }, null, { label: t('menu.close'), onClick: close }] },
          {
            label: t('menu.message'),
            items: [
              { label: t('menu.reply'), onClick: respond('reply') },
              { label: t('menu.replyAll'), onClick: respond('replyAll') },
              { label: t('menu.forward'), onClick: respond('forward') },
            ],
          },
        ]}
      />
      <WindowToolbar variant="gradient" className={styles.toolbar}>
        <ToolButton icon={ReplyIcon} label={t('tool.reply')} onClick={respond('reply')} />
        <ToolButton icon={ReplyAllIcon} label={t('tool.replyAll')} onClick={respond('replyAll')} />
        <ToolButton icon={ForwardIcon} label={t('tool.forward')} onClick={respond('forward')} />
        <MenuSeparator direction="vertical" />
        <ToolButton icon={DeleteIcon} label={t('tool.delete')} onClick={remove} />
      </WindowToolbar>
      <div className={styles.preview}>
        <MessageView windowId={windowId} message={message} isFull />
      </div>
    </div>
  );
};
