import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './PropertySheet.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { acceptSheet } from './acceptSheet';

export interface SheetTab {
  label: string;
  content: React.ReactNode;
}

export interface PropertySheetProps {
  tabs: SheetTab[];
  /** Nombre d'onglets de la première rangée, quand ils n'y tiennent pas tous. */
  firstRow?: number;
  /** Onglet montré à l'ouverture. */
  initialTab?: number;
  /** « Appliquer » est grisé tant que rien n'a changé. */
  hasChanges: boolean;
  /** Sans « Appliquer » : la feuille n'enregistre qu'en se fermant. */
  hasNoApply?: boolean;
  /** Enregistre ; `false` si c'est impossible, la feuille reste alors ouverte. */
  onApply: () => boolean | void;
  onClose: () => void;
}

/**
 * Feuille de propriétés : des onglets et OK, Annuler, Appliquer. Elle remplit
 * une boîte de dialogue (`SheetDialog`) ou une fenêtre à elle (`SheetWindow`).
 */
export const PropertySheet: React.FC<PropertySheetProps> = (props) => {
  const { tabs, firstRow, initialTab = 0, hasChanges, hasNoApply = false, onApply, onClose } = props;
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const [selected, setSelected] = useState(initialTab);

  const isFirstRow = firstRow === undefined ? undefined : (index: number) => index < firstRow;

  return (
    <div className={styles.sheet}>
      <Tabs selectedIndex={selected} onSelect={setSelected} className={`react-tabs ${styles.tabs}`}>
        <TabList className={`react-tabs__tab-list ${isFirstRow ? styles.tabRows : ''}`}>
          {tabs.map(({ label }, index) => (
            // La rangée de l'onglet choisi passe devant, contre la feuille.
            <Tab key={label} style={isFirstRow === undefined ? undefined : { order: isFirstRow(index) === isFirstRow(selected) ? 2 : 0 }}>
              {label}
            </Tab>
          ))}
          {isFirstRow && <li role="presentation" className={styles.rowBreak} />}
        </TabList>
        {tabs.map(({ label, content }) => (
          <TabPanel key={label}>
            <div className={styles.panel}>{content}</div>
          </TabPanel>
        ))}
      </Tabs>
      <div className={styles.buttons}>
        <Button data-autofocus="" onClick={() => acceptSheet(props)}>
          {t('ok')}
        </Button>
        <Button onClick={onClose}>{t('cancel')}</Button>
        {!hasNoApply && (
          <Button disabled={!hasChanges} onClick={() => void onApply()}>
            {t('apply')}
          </Button>
        )}
      </div>
    </div>
  );
};
