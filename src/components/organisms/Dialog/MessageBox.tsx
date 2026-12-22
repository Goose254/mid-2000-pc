import React, { useEffect } from 'react';
import styles from './Dialog.module.scss';

import { playSound } from '@/common/sound/playSound';
import ErrorIcon from '@/assets/icons/message-error.svg';
import InfoIcon from '@/assets/icons/message-info.svg';
import QuestionIcon from '@/assets/icons/message-question.svg';
import WarningIcon from '@/assets/icons/message-warning.svg';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from './Dialog';

export type MessageIcon = 'warning' | 'error' | 'info' | 'question';

const ICONS: Record<MessageIcon, string> = { warning: WarningIcon, error: ErrorIcon, info: InfoIcon, question: QuestionIcon };

/** Icône système d'une boîte de message. */
export const DialogIcon: React.FC<{ kind: MessageIcon }> = ({ kind }) => <img className={styles.msgIcon} src={ICONS[kind]} alt="" />;

interface MessageBoxProps {
  windowId?: string;
  title: string;
  icon: MessageIcon;
  message: React.ReactNode;
  /** Bouton principal (validé par Entrée). */
  confirmLabel: string;
  onConfirm: () => void;
  /** Bouton « Non » d'une question à trois réponses (Oui / Non / Annuler). */
  denyLabel?: string;
  onDeny?: () => void;
  /** Bouton secondaire optionnel (ex. « Annuler »), aussi celui d'Échap. */
  cancelLabel?: string;
  onCancel?: () => void;
}

/** Boîte de message XP standard : icône, texte et un à trois boutons. */
export const MessageBox: React.FC<MessageBoxProps> = ({
  windowId,
  title,
  icon,
  message,
  confirmLabel,
  onConfirm,
  denyLabel,
  onDeny,
  cancelLabel,
  onCancel,
}) => {
  const close = onCancel ?? onConfirm;

  useEffect(() => {
    // Sous XP, une simple question est muette.
    if (icon !== 'question') playSound(({ warning: 'exclamation', error: 'error', info: 'asterisk' } as const)[icon]);
  }, [icon]);
  return (
    <Dialog windowId={windowId} title={title} onClose={close} onEnter={onConfirm}>
      <div className={styles.msgContent}>
        <DialogIcon kind={icon} />
        <div className={styles.msgText}>{message}</div>
      </div>
      <div className={styles.buttonsRow}>
        <Button className={styles.dialogButton} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        {denyLabel && (
          <Button className={styles.dialogButton} onClick={onDeny}>
            {denyLabel}
          </Button>
        )}
        {cancelLabel && (
          <Button className={styles.dialogButton} onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
      </div>
    </Dialog>
  );
};
