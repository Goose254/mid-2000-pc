import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './AboutDialog.module.scss';

import { useComputerStore } from '@/common/stores/computerStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import XPLogo from '@/assets/xp-logon-logo.png';
import { Button } from '@/components/atoms/Button/Button';

interface AboutContentProps {
  /** Nom du programme décrit : « Bloc-notes », « Windows »... */
  program: string;
  /** Absente pour Windows lui-même. */
  icon?: string;
  /** Auteur du programme, quand Windows le cite. */
  credit?: string;
  onClose: () => void;
}

/** Bandeau, version et licence : l'intérieur de « À propos de... ». */
export const AboutContent: React.FC<AboutContentProps> = ({ program, icon, credit, onClose }) => {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'about' });
  const user = useCurrentUser();
  const { owner, organization } = useComputerStore();
  return (
    <>
      <div className={styles.banner}>
        <small>
          Copyright © 1985-2001
          <br />
          Microsoft Corporation
        </small>
        <span className={styles.flag} style={{ backgroundImage: `url("${XPLogo}")` }} />
        <span className={styles.name}>
          <span>Microsoft</span>
          <strong>
            Windows<em>xp</em>
          </strong>
          <span>Professional</span>
        </span>
        <span className={styles.maker}>Microsoft</span>
      </div>
      <div className={styles.content}>
        {icon ? <img src={icon} alt="" /> : <span className={styles.noIcon} />}
        <div>
          <p>
            {program}
            <br />
            Version 5.1 (Build 2600.xpsp_sp3 : Service Pack 3)
            {credit && (
              <>
                <br />
                {credit}
              </>
            )}
          </p>
          <p>{t('notice')}</p>
          <p className={styles.licensed}>
            {t('licensed')}
            <span>{owner || user?.name}</span>
            {organization && <span>{organization}</span>}
          </p>
          <hr />
          <div className={styles.memory}>
            <span>{t('memory')}</span>
            <span>
              {(2096616).toLocaleString(i18n.language)} {t('kilobytes')}
            </span>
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
