import { createContext } from 'react';

interface MenuBarState {
  /** Identifiant du menu ouvert dans la barre, ou `null`. */
  openMenuId: string | null;
  setOpenMenuId: (id: string | null) => void;
}

/** Une barre n'a qu'un menu ouvert à la fois ; fourni par `WindowToolbar`. */
export const MenuBarContext = createContext<MenuBarState>({ openMenuId: null, setOpenMenuId: () => {} });
