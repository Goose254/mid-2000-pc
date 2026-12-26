import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './junk.module.scss';

import { Button } from '@/components/atoms/Button/Button';

export const Refusal: React.FC<{ icon: string; onClose: () => void }> = ({ icon, onClose }) => {
  const { t } = useTranslation('Junk', { keyPrefix: 'titan.refusal' });
  return (
    <div className={styles.refusal}>
      <img src={icon} alt="" width={40} height={40} />
      <p>{t('text')}</p>
      <div>
        <Button type="button" disabled>{t('remove')}</Button>
        <Button type="button" autoFocus onClick={onClose}>{t('keep')}</Button>
      </div>
    </div>
  );
};
