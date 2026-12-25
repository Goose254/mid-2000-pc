import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

interface YellowBarProps {
  icon: string;
  text: string;
  /** Un clic n'importe où sur la barre. */
  onOpen: (event: React.MouseEvent) => void;
  onClose: () => void;
}

/** Barre d'informations du Service Pack 2, au-dessus de la page. */
export const YellowBar: React.FC<YellowBarProps> = ({ icon, text, onOpen, onClose }) => {
  const { t } = useTranslation('InternetExplorer', { keyPrefix: 'popup' });
  return (
    <div className={styles.informationBar}>
      <button type="button" onClick={onOpen} onContextMenu={onOpen}>
        <img src={icon} alt="" width={16} height={16} />
        <span role="alert">{text}</span>
      </button>
      <button type="button" aria-label={t('closeBar')} title={t('closeBar')} onClick={onClose} />
    </div>
  );
};
