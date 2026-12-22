import React, { useState } from 'react';
import styles from './ColorDialog.module.scss';

import { ColorDialog } from './ColorDialog';

/** Bouton qui montre une couleur et ouvre « Couleurs » pour en changer. */
export const ColorButton: React.FC<{ windowId: string; color: string; onChange: (color: string) => void }> = ({ windowId, color, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" className={styles.colorButton} style={{ '--color': color } as React.CSSProperties} aria-label={color} onClick={() => setIsOpen(true)} />
      {isOpen && (
        <ColorDialog
          windowId={windowId}
          color={color}
          onSelect={(chosen) => {
            setIsOpen(false);
            onChange(chosen);
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
};
