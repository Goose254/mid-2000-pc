import { createContext } from 'react';

/** Referme le menu ouvert ; fourni par `PopupMenu` et par le menu Démarrer. */
export const MenuCloseContext = createContext<() => void>(() => {});
