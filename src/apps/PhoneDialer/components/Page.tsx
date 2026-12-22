import React from 'react';
import styles from './dialer.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, type Box } from '@/components/organisms/DialogPage/DialogPage';

interface PageProps {
  windowId?: string;
  title: string;
  size: [width: number, height: number];
  onEnter?: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

/** Boîte du Numéroteur, dont les boutons ne sont pas toujours OK et Annuler. */
export const Page: React.FC<PageProps> = ({ windowId, title, size, onEnter, onClose, children }) => (
  <Dialog windowId={windowId} title={title} onEnter={onEnter} onClose={onClose}>
    <div data-page="" className={styles.dialog}>
      <DialogPage size={size}>{children}</DialogPage>
    </div>
  </Dialog>
);

export const PageButton: React.FC<{ box: Box; label: string; disabled?: boolean; onClick: () => void }> = ({ box, label, ...props }) => (
  <At box={box}>
    <Button {...props}>{label}</Button>
  </At>
);
