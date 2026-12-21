import React, { useEffect, useState } from 'react';
import styles from './AddressBar.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';

interface AddressBarProps {
  label: string;
  icon: string;
  /** Adresse actuelle ; le champ y revient à chaque changement. */
  address: string;
  /** Adresses de la liste déroulante. */
  suggestions: string[];
  onNavigate: (address: string) => void;
}

/** Barre d'adresse de l'Explorateur et d'Internet Explorer : icône, champ et bouton « OK ». */
export const AddressBar: React.FC<AddressBarProps> = ({ label, icon, address, suggestions, onNavigate }) => {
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
          <Button type="button" size="small" className={styles.okButton} onClick={() => onNavigate(text)}>
            OK
          </Button>
        </div>
      </div>
    </WindowToolbar>
  );
};
