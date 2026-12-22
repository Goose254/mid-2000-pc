import React from 'react';

import { AboutContent } from './AboutContent';
import { Dialog } from './Dialog';

interface AboutDialogProps {
  windowId?: string;
  title: string;
  /** Nom du programme décrit : « Bloc-notes », « Windows »... */
  program: string;
  icon: string;
  onClose: () => void;
}

/** « À propos de... », la même boîte pour tous les accessoires de Windows. */
export const AboutDialog: React.FC<AboutDialogProps> = ({ windowId, title, program, icon, onClose }) => (
  <Dialog windowId={windowId} title={title} onClose={onClose} onEnter={onClose}>
    <AboutContent program={program} icon={icon} onClose={onClose} />
  </Dialog>
);
