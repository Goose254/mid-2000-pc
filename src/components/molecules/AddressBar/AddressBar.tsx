import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './AddressBar.module.scss';

import { Input } from '@/components/atoms/Input/Input';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import GoIcon from '@/assets/icons/address-go.png';

interface AddressBarProps {
  label: string;
  icon: string;
  /** Adresse actuelle ; le champ y revient à chaque changement. */
  address: string;
  /** Adresses de la liste déroulante. */
  suggestions: string[];
  onNavigate: (address: string) => void;
  /** Ce qui suit le bouton (barre des liens). */
  children?: React.ReactNode;
}

/** Barre d'adresse de l'Explorateur et d'Internet Explorer : icône, champ et bouton « OK » (« Go » en anglais). */
export const AddressBar: React.FC<AddressBarProps> = ({ label, icon, address, suggestions, onNavigate, children }) => {
  const { t } = useTranslation();
  const [text, setText] = useState(address);
  useEffect(() => setText(address), [address]);

  return (
    <WindowToolbar variant="gradient" lastToolbar className={styles.toolbar}>
      <div className={styles.row}>
        <span className={styles.label}>{label}</span>
        <div className={styles.fieldRow}>
          <div className={styles.shell}>
            <img src={icon} alt="" className={styles.icon} />
            <Input
              value={text}
              aria-label={label}
              hasDropdown
              dropdownOptions={suggestions}
              onDropdownValueSelect={onNavigate}
              onFocus={(event) => event.target.select()}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onNavigate(text);
                if (event.key === 'Escape') setText(address);
              }}
              wrapperClassName={styles.wrapper}
              className={styles.field}
            />
          </div>
          <button type="button" className={styles.goButton} onClick={() => onNavigate(text)}>
            <img src={GoIcon} alt="" />
            {t('addressBar.go')}
          </button>
          {children}
        </div>
      </div>
    </WindowToolbar>
  );
};
