import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SchemePreview } from './Preview';
import styles from './display.module.scss';

import type { DisplaySettings } from '@/common/stores/displayStore';
import { Select } from '@/components/atoms/Select/Select';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';

interface AdvancedDialogProps {
  windowId: string;
  settings: DisplaySettings;
  onSubmit: (color: string) => void;
  onClose: () => void;
}

/** « Apparence avancée » : sous le style Windows XP, seule la couleur du Bureau y a un effet. */
export const AdvancedDialog: React.FC<AdvancedDialogProps> = ({ windowId, settings, onSubmit, onClose }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'advancedAppearance' });
  const [color, setColor] = useState(settings.color);
  return (
    <FormDialog windowId={windowId} title={t('title')} buttonsBelow onSubmit={() => onSubmit(color)} onClose={onClose}>
      <div className={styles.advanced}>
        <SchemePreview scheme={settings.scheme} color={color} />
        <p>{t('note')}</p>
        <div className={styles.advancedRow}>
          <label>
            {t('item')}
            <Select>
              <option>{t('desktop')}</option>
            </Select>
          </label>
          <label>
            {t('color')}
            <span className={styles.color} style={{ '--color': color } as React.CSSProperties}>
              <input type="color" value={color} onChange={({ target }) => setColor(target.value)} />
            </span>
          </label>
        </div>
      </div>
    </FormDialog>
  );
};
