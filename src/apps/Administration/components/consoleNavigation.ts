import { createContext } from 'react';

/** Ce que l'arborescence d'une console donne à ses boutons : reculer, avancer, remonter, se cacher. */
export interface ConsoleNavigation {
  back?: () => void;
  forward?: () => void;
  up?: () => void;
  showsTree: boolean;
  setShowsTree: (showsTree: boolean) => void;
}

export const ConsoleNavigationContext = createContext<ConsoleNavigation | null>(null);
