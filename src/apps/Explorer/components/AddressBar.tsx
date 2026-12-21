import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './chrome.module.scss';

import { ROOT_PATH } from '@/common/fs';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';

import { COMPUTER, CONTROL_PANEL, folderLocation, locationIcon, locationTitle, SPECIAL_PATHS, TRASH } from '../model';
import { useExplorer } from '../useExplorer';

/** Emplacements proposés dans la liste déroulante. */
const PLACES = [
  folderLocation(SPECIAL_PATHS.desktop),
  folderLocation(SPECIAL_PATHS.myDocuments),
  COMPUTER,
  folderLocation(ROOT_PATH),
  CONTROL_PANEL,
  folderLocation(SPECIAL_PATHS.sharedDocuments),
  TRASH,
];

/** Barre d'adresse : icône, champ éditable et bouton « OK ». */
export const AddressBar: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, options, navigatePath } = useExplorer();
  const { location } = state;
  const current = location.kind === 'folder' && options.pathInAddressBar ? location.path : locationTitle(location);
  const [text, setText] = useState(current);

  // Resynchronise le champ à chaque changement d'emplacement.
  useEffect(() => setText(current), [current]);

  return (
    <WindowToolbar variant="gradient" lastToolbar className={styles.addressToolbar}>
      <div className={styles.addressRow}>
        <span className={styles.addressLabel}>{t('address.label')}</span>
        <div className={styles.addressFieldRow}>
          <div className={styles.addressInputShell}>
            <img src={locationIcon(location)} alt="" className={styles.addressInputIcon} />
            <Input
              value={text}
              aria-label={t('address.label')}
              dropdownOptions={PLACES.map(locationTitle)}
              onDropdownValueSelect={navigatePath}
              onFocus={(event) => event.target.select()}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') navigatePath(text);
                if (event.key === 'Escape') setText(current);
              }}
              wrapperClassName={styles.addressInputWrapper}
              className={styles.addressInputField}
            />
          </div>
          <Button type="button" size="small" className={styles.addressOkButton} onClick={() => navigatePath(text)}>
            OK
          </Button>
        </div>
      </div>
    </WindowToolbar>
  );
};
