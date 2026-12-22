import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './display.module.scss';

import { Input } from '@/components/atoms/Input/Input';
import { FormDialog } from '@/components/organisms/Dialog/FormDialog';

interface MarqueeDialogProps {
  windowId: string;
  text: string;
  onSubmit: (text: string) => void;
  onClose: () => void;
}

/** « Paramètres » de l'écran de veille « Texte défilant ». */
export const MarqueeDialog: React.FC<MarqueeDialogProps> = ({ windowId, text, onSubmit, onClose }) => {
  const { t } = useTranslation('DisplayProperties', { keyPrefix: 'screensaver' });
  const [draft, setDraft] = useState(text);
  return (
    <FormDialog windowId={windowId} title={t('marqueeOptions')} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <label className={styles.marquee}>
        {t('text')}
        <Input value={draft} maxLength={80} onChange={({ target }) => setDraft(target.value)} />
      </label>
    </FormDialog>
  );
};
