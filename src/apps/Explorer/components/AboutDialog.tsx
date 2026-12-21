import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dialogs.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

/** « À propos de Windows ». */
export const AboutDialog: React.FC<{ windowId?: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Explorer');
  return (
    <Dialog windowId={windowId} title={t('about.title')} onClose={onClose} onEnter={onClose}>
      <div className={styles.about}>
        <strong>Microsoft&nbsp;Windows</strong>
        <div>Version 5.1 (Build 2600.xpsp_sp3)</div>
        <div>Service Pack 3</div>
        <p>{t('about.notice')}</p>
      </div>
      <div className={styles.buttons}>
        <Button onClick={onClose}>OK</Button>
      </div>
    </Dialog>
  );
};
