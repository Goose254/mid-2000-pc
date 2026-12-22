import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './AboutDialog.module.scss';

import { useCurrentUser } from '@/common/stores/usersStore';
import XPLogo from '@/assets/xp-boot-logo.png';
import { Button } from '@/components/atoms/Button/Button';

interface AboutContentProps {
  /** Nom du programme décrit : « Bloc-notes », « Windows »... */
  program: string;
  icon: string;
  onClose: () => void;
}

/** Bandeau, version et licence : l'intérieur de « À propos de... ». */
export const AboutContent: React.FC<AboutContentProps> = ({ program, icon, onClose }) => {
  const { t } = useTranslation('common', { keyPrefix: 'about' });
  const user = useCurrentUser();
  return (
    <>
      <div className={styles.banner}>
        <img src={XPLogo} alt="Windows XP" />
      </div>
      <div className={styles.content}>
        <img src={icon} alt="" />
        <div>
          <p>
            {program}
            <br />
            Version 5.1 (Build 2600.xpsp_sp3 : Service Pack 3)
          </p>
          <p>{t('notice')}</p>
          <p>
            {t('licensed')}
            <br />
            {user?.name}
          </p>
          <hr />
          <div className={styles.memory}>
            <span>{t('memory')}</span>
            <span>2 096 616 {t('kilobytes')}</span>
          </div>
        </div>
      </div>
      <div className={styles.buttons}>
        <Button autoFocus onClick={onClose}>
          OK
        </Button>
      </div>
    </>
  );
};
