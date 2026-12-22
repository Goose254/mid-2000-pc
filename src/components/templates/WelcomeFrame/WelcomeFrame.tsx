import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './WelcomeFrame.module.scss';

import XPLogo from '@/assets/xp-logon-logo.png';

interface WelcomeFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  footer?: React.ReactNode;
}

/**
 * Décor commun à l'écran d'accueil, à « Bienvenue » et à la fin de session :
 * bandeau bleu en haut, lueur dans le coin, bandeau violet en bas.
 */
export const WelcomeFrame: React.FC<WelcomeFrameProps> = ({ footer, children, className, ...props }) => (
  <div className={`${styles.frame} ${className ?? ''}`} {...props}>
    <div className={styles.top} />
    <div className={styles.body}>{children}</div>
    <div className={styles.bottom}>{footer}</div>
  </div>
);

/** Trait vertical au milieu de l'écran : il reste quand « Bienvenue » remplace le logo. */
export const WelcomeDivider: React.FC = () => <div className={styles.divider} />;

/** Logo et phrase dessous, alignés à droite. */
export const WelcomeBrand: React.FC<{ message: string }> = ({ message }) => {
  const { t } = useTranslation('common', { keyPrefix: 'session.logon' });
  return (
    <div className={styles.brand}>
      <img src={XPLogo} alt={`${t('brandLine1')} ${t('brandLine2')} ${t('edition')}`} draggable={false} />
      <p>{message}</p>
    </div>
  );
};
