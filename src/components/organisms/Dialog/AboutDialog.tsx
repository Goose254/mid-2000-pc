import React from 'react';
import styles from './AboutDialog.module.scss';

import { AboutContent } from './AboutContent';
import { Dialog } from './Dialog';

interface AboutDialogProps {
  windowId?: string;
  title: string;
  /** Nom du programme décrit : « Bloc-notes », « Windows »... */
  program: string;
  icon: string;
  credit?: string;
  onClose: () => void;
}

/** « À propos de... », la même boîte pour tous les accessoires de Windows. */
export const AboutDialog: React.FC<AboutDialogProps> = ({ windowId, title, program, icon, credit, onClose }) => (
  <Dialog windowId={windowId} title={title} onClose={onClose} onEnter={onClose}>
    <div className={styles.sheet}>
      <AboutContent program={program} icon={icon} credit={credit} onClose={onClose} />
    </div>
  </Dialog>
);
