import React from 'react';
import styles from './PropertySheet.module.scss';

import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { acceptSheet } from './acceptSheet';
import { PropertySheet, PropertySheetProps } from './PropertySheet';

type SheetDialogProps = PropertySheetProps & {
  windowId?: string;
  title: string;
  width?: number;
  /** Hauteur minimale des onglets : la boîte ne change pas de taille de l'un à l'autre. */
  panelHeight?: number;
};

/** Feuille de propriétés dans une boîte de dialogue. */
export const SheetDialog: React.FC<SheetDialogProps> = ({ windowId, title, width = 340, panelHeight = 320, ...sheet }) => (
  <Dialog hasHelp windowId={windowId} title={title} onClose={sheet.onClose} onEnter={() => acceptSheet(sheet)}>
    <div className={styles.dialog} style={{ width, '--panel-height': `${panelHeight}px` } as React.CSSProperties}>
      <PropertySheet {...sheet} />
    </div>
  </Dialog>
);
