import React, { useEffect, useRef } from 'react';
import styles from './PropertySheet.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { acceptSheet } from './acceptSheet';
import { PropertySheet, PropertySheetProps } from './PropertySheet';

type SheetWindowProps = Omit<PropertySheetProps, 'onClose'> & { windowId: string };

/** Feuille de propriétés qui occupe toute une fenêtre (Affichage, Système...). */
export const SheetWindow: React.FC<SheetWindowProps> = ({ windowId, ...sheet }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const onClose = () => useWindowsStore.getState().closeWindow(windowId);

  useEffect(() => rootRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), []);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'Enter' && !(event.target as HTMLElement).matches('button, textarea')) {
      event.preventDefault();
      acceptSheet({ ...sheet, onClose });
    }
  };

  return (
    <div ref={rootRef} className={styles.window} tabIndex={-1} onKeyDown={handleKeyDown}>
      <PropertySheet {...sheet} onClose={onClose} />
    </div>
  );
};
