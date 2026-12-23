import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './networkNotices.module.scss';

import { useMessagesStore } from '@/common/network/messages';
import { playSound } from '@/common/sound/playSound';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

/** « Service Affichage des messages » : les messages de `net send`, l'un après l'autre. */
export const MessengerService: React.FC = () => {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'network.messenger' });
  const message = useMessagesStore((state) => state.messages[0]);
  const { dismiss } = useMessagesStore.getState();

  useEffect(() => {
    if (message) playSound('ding');
  }, [message]);

  if (!message) return null;
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'medium' }).format(message.time);
  return (
    <Dialog key={message.time} title={t('title')} onClose={dismiss} onEnter={dismiss} isNotice>
      <div className={styles.message}>
        <p>{t('heading', { from: message.from, to: message.to, date })}</p>
        <p>{message.text}</p>
        <Button data-autofocus="" onClick={dismiss}>OK</Button>
      </div>
    </Dialog>
  );
};
