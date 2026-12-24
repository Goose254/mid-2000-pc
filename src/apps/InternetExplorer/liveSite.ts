import type React from 'react';

import type { PageViewHandlers } from './components/PageView';

export interface LivePageProps extends PageViewHandlers {
  windowId: string;
  url: string;
  zoom: number;
  /** Titre de la page, pour la barre de titre et l'historique, et son icône si elle en a une. */
  onTitle: (title: string, icon?: React.ReactElement) => void;
  /** La page veut ouvrir une fenêtre que personne n'a demandée : le bloqueur en décide. */
  onPopup: (open: () => void) => void;
}

/** Site qui vit sous les yeux de l'internaute, au lieu d'une page HTML figée. */
export interface LiveSite {
  title: () => string;
  /** « Actualiser » ne recharge rien : le site en fait ce qu'il veut. */
  refresh: () => void;
  /** Code HTML de la page telle qu'elle est affichée. */
  source: (page: HTMLElement) => string;
  Page: React.ComponentType<LivePageProps>;
}
