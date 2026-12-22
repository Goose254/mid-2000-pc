import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './dxDiag.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';

export interface FieldRow {
  label: string;
  value: string | undefined;
  y: number;
}

/** Colonnes d'étiquettes alignées à droite et de valeurs, comme sur toutes les pages. */
export const Fields: React.FC<{ rows: FieldRow[]; label: [x: number, width: number]; value: [x: number, width: number] }> = ({ rows, label, value }) => (
  <>
    {rows.map((row) => (
      <React.Fragment key={row.y}>
        <At box={[label[0], row.y, label[1], 13]} className={styles.right}>
          {row.label}
        </At>
        <At box={[value[0], row.y, value[1], 13]} className={styles.value}>
          <span title={row.value}>{row.value}</span>
        </At>
      </React.Fragment>
    ))}
  </>
);

/** « Remarques » : au même endroit sur chaque page. */
export const Notes: React.FC<{ text: string }> = ({ text }) => {
  const { t } = useTranslation('DxDiag');
  return (
    <PageGroup box={[10, 323, 676, 83]} label={t('notes')}>
      <At box={[20, 340, 658, 57]}>
        <textarea readOnly aria-label={t('notes')} value={text} />
      </At>
    </PageGroup>
  );
};

interface AccelerationProps {
  y: number;
  label: string;
  labelBox: [x: number, width: number];
  state: string;
  isOn: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

/** Une accélération, son état et le bouton qui la change. */
export const Acceleration: React.FC<AccelerationProps> = ({ y, label, labelBox, state, isOn, disabled, onToggle }) => {
  const { t } = useTranslation('DxDiag');
  return (
    <>
      <At box={[labelBox[0], y + 5, labelBox[1], 13]} className={styles.right}>
        {label}
      </At>
      <At box={[189, y + 5, 85, 13]}>{state}</At>
      <At box={[284, y, 75, 23]}>
        <Button disabled={disabled} aria-label={`${t(isOn ? 'toggle.disable' : 'toggle.enable')} - ${label}`} onClick={onToggle}>
          {t(isOn ? 'toggle.disable' : 'toggle.enable')}
        </Button>
      </At>
    </>
  );
};
