import React, { useEffect } from 'react';
import styles from './Dialog.module.scss';

import { playSound } from '@/common/sound/playSound';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from './Dialog';

/** Icônes système des boîtes de message, dessinées en SVG (aucune ressource externe). */
export const DialogIcon: React.FC<{ kind: 'warning' | 'error' | 'info' }> = ({ kind }) => {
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
  icon: 'warning' | 'error' | 'info';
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

  useEffect(() => playSound(({ warning: 'exclamation', error: 'error', info: 'ding' } as const)[icon]), [icon]);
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
