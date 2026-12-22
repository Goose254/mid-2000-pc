import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './welcome.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Button } from '@/components/atoms/Button/Button';
import XPLogo from '@/assets/xp-logon-logo.png';

/** « Windows est déjà activé. » */
export const ActivationWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Welcome', { keyPrefix: 'activation' });
  const close = () => useWindowsStore.getState().closeWindow(windowId);
  return (
    <div className={styles.activation} onKeyDown={(event) => event.key === 'Escape' && close()}>
      <div className={styles.activationHeader}>{t('title')}</div>
      <div className={styles.activationBody}>
        <div>
          <h2>{t('product')}</h2>
          <p>{t('activated')}</p>
          <p>{t('exit')}</p>
        </div>
        <img src={XPLogo} alt="" />
      </div>
      <div className={styles.activationFooter}>
        <Button autoFocus onClick={close}>
          OK
        </Button>
      </div>
    </div>
  );
};
