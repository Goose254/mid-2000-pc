import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './notepad.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

interface GoToDialogProps {
  windowId: string;
  currentLine: number;
  onSubmit: (line: number) => void;
  onClose: () => void;
}

/** « Atteindre la ligne ». */
export const GoToDialog: React.FC<GoToDialogProps> = ({ windowId, currentLine, onSubmit, onClose }) => {
  const { t } = useTranslation('Notepad', { keyPrefix: 'goTo' });
  const { t: tCommon } = useTranslation();
  const [line, setLine] = useState(String(currentLine));
  const submit = () => onSubmit(Number(line));

  return (
    <Dialog windowId={windowId} title={t('title')} onClose={onClose} onEnter={submit}>
      <label className={styles.goToField}>
        <span>{t('line')}</span>
        <Input
          value={line}
          inputMode="numeric"
          onFocus={(event) => event.target.select()}
          onChange={(event) => setLine(event.target.value.replace(/\D/g, ''))}
        />
      </label>
      <div className={styles.dialogButtonsRow}>
        <Button disabled={line === ''} onClick={submit}>
          {tCommon('dialog.ok')}
        </Button>
        <Button onClick={onClose}>{tCommon('dialog.cancel')}</Button>
      </div>
    </Dialog>
  );
};
