import React, { useEffect } from 'react';
import styles from './Dialog.module.scss';

import { playSound } from '@/common/sound/playSound';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from './Dialog';

export type MessageIcon = 'warning' | 'error' | 'info' | 'question';

/** Icônes système des boîtes de message, dessinées en SVG (aucune ressource externe). */
export const DialogIcon: React.FC<{ kind: MessageIcon }> = ({ kind }) => {
  if (kind === 'warning') {
    // Triangle jaune avec point d'exclamation (avertissement XP).
    return (
      <svg className={styles.msgIcon} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 2 L31 29 L1 29 Z" fill="#ffd21c" stroke="#c99a00" strokeWidth="1" strokeLinejoin="round" />
        <rect x="14.4" y="11" width="3.2" height="10" rx="1" fill="#000" />
        <rect x="14.4" y="23" width="3.2" height="3.2" rx="1" fill="#000" />
      </svg>
    );
  }
  if (kind === 'error') {
    // Cercle rouge avec croix blanche (erreur / accès refusé).
    return (
      <svg className={styles.msgIcon} viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="#e33d3d" stroke="#a01414" strokeWidth="1" />
        <path d="M10 10 L22 22 M22 10 L10 22" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'question') {
    // Bulle blanche au point d'interrogation bleu (question).
    return (
      <svg className={styles.msgIcon} viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 2a13 13 0 0 1 3 25.600L21 31l-6.5-3A13 13 0 0 1 16 2z" fill="#fff" stroke="#8a94a8" strokeLinejoin="round" />
        <path d="M11.5 11.500q0-4.5 4.7-4.5 4.6 0 4.6 4 0 2.5-2.6 4-2 1.2-2 3.2" fill="none" stroke="#1a63c4" strokeWidth="3" />
        <circle cx="16.2" cy="22.3" r="1.9" fill="#1a63c4" />
      </svg>
    );
  }
  // Cercle bleu avec « i » (information).
  return (
    <svg className={styles.msgIcon} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#1a63c4" stroke="#0d3f86" strokeWidth="1" />
      <circle cx="16" cy="9.5" r="2.1" fill="#fff" />
      <rect x="14.2" y="13.5" width="3.6" height="11" rx="1" fill="#fff" />
    </svg>
  );
};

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
    if (icon !== 'question') playSound(({ warning: 'exclamation', error: 'error', info: 'ding' } as const)[icon]);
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
