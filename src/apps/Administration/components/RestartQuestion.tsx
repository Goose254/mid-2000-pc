import React from 'react';
import { useTranslation } from 'react-i18next';

import { useSystemStore } from '@/common/stores/systemStore';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

/** « Modification des paramètres système » : redémarrer pour que le matériel s'y mette. */
export const RestartQuestion: React.FC<{ windowId?: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'devices.restart' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  return (
    <MessageBox
      windowId={windowId}
      title={t('title')}
      icon="question"
      message={t('question')}
      confirmLabel={tDialog('yes')}
      onConfirm={() => {
        onClose();
        useSystemStore.getState().requestRestart();
      }}
      cancelLabel={tDialog('no')}
      onCancel={onClose}
    />
  );
};
