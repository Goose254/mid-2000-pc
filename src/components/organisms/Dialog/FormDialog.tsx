import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './FormDialog.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from './Dialog';

interface FormDialogProps {
  windowId: string;
  title: string;
  /** Faux tant que la saisie n'est pas acceptable : « OK » est grisé. */
  isValid?: boolean;
  /** « OK » et « Annuler » en bas à droite, plutôt que sur le côté. */
  buttonsBelow?: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

/** Boîte de réglages : les champs à gauche, « OK » et « Annuler » à droite. */
export const FormDialog: React.FC<FormDialogProps> = ({ windowId, title, isValid = true, buttonsBelow = false, onSubmit, onClose, children }) => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const submit = () => {
    if (!isValid) return;
    onSubmit();
    onClose();
  };
  return (
    <Dialog hasHelp windowId={windowId} title={title} onClose={onClose} onEnter={submit}>
      <div className={`${styles.form} ${buttonsBelow ? styles.below : ''}`}>
        <div className={styles.fields}>{children}</div>
        <div className={styles.buttons}>
          <Button disabled={!isValid} onClick={submit}>
            {t('ok')}
          </Button>
          <Button onClick={onClose}>{t('cancel')}</Button>
        </div>
      </div>
    </Dialog>
  );
};
