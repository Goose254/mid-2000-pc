import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage } from './DialogPage';
import styles from './DialogPage.module.scss';

interface PageDialogProps {
  /** Aucune pour une boîte du bureau. */
  windowId?: string;
  title: string;
  size: [width: number, height: number];
  /** Coin de « OK » et celui de « Annuler ». */
  ok: [x: number, y: number];
  cancel: [x: number, y: number];
  isValid?: boolean;
  /** Enregistre ; `false` laisse la boîte ouverte. */
  onSubmit: () => boolean | void;
  onClose: () => void;
  children: React.ReactNode;
}

/** Boîte de dialogue aux positions d'origine, avec « OK » et « Annuler ». */
export const PageDialog: React.FC<PageDialogProps> = ({ windowId, title, size, ok, cancel, isValid = true, onSubmit, onClose, children }) => {
  const { t } = useTranslation('common', { keyPrefix: 'dialog' });
  const submit = () => {
    if (isValid && onSubmit() !== false) onClose();
  };
  return (
    <Dialog hasHelp windowId={windowId} title={title} onClose={onClose} onEnter={submit}>
      <div data-page="" className={styles.dialog}>
        <DialogPage size={size}>
          {children}
          <At box={[...ok, 75, 23]}>
            <Button disabled={!isValid} onClick={submit}>
              {t('ok')}
            </Button>
          </At>
          <At box={[...cancel, 75, 23]}>
            <Button onClick={onClose}>{t('cancel')}</Button>
          </At>
        </DialogPage>
      </div>
    </Dialog>
  );
};
