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

  // Comme sous Windows : le premier réglage de l'onglet, sinon « OK ».
  useEffect(() => {
    const root = rootRef.current;
    const first = root?.querySelector<HTMLElement>(
      '.react-tabs__tab-panel--selected :is(select, input, button, textarea, [tabindex="0"]):not(:disabled)'
    );
    (first ?? root?.querySelector<HTMLElement>('[data-autofocus]'))?.focus({ preventScroll: true });
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Tab') delete rootRef.current?.dataset.quiet;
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
    <div ref={rootRef} data-quiet="" className={styles.window} tabIndex={-1} onKeyDown={handleKeyDown}>
      <PropertySheet {...sheet} onClose={onClose} />
    </div>
  );
};
