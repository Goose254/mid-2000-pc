import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './storage.module.scss';

import AppIcon from '@/assets/icons/disk-management.svg';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

/** « À propos » : ce programme n'est pas de Microsoft, sa boîte le dit. */
export const AboutStorage: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('StorageManager', { keyPrefix: 'about' });
  const { t: tCommon } = useTranslation();
  return (
    <Dialog windowId={windowId} title={t('title')} onClose={onClose} onEnter={onClose}>
      <div className={styles.about}>
        <img src={AppIcon} alt="" />
        <div>
          <b>{tCommon('apps.storageManager')}</b>
          <p>{t('origin')}</p>
          <p>{t('scope')}</p>
        </div>
      </div>
      <div className={styles.buttons}>
        <Button autoFocus onClick={onClose}>{tCommon('dialog.ok')}</Button>
      </div>
    </Dialog>
  );
};
