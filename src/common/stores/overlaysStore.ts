import { create } from 'zustand';

export interface OverlayState {
  /** Boîte « Arrêter l'ordinateur » ou « Fermer la session Windows » ouverte. */
  powerDialog: 'shutdown' | 'logoff' | null;
  setPowerDialog: (dialog: OverlayState['powerDialog']) => void;
  /** « Propriétés de la Barre des tâches et du menu Démarrer ». */
  showsTaskbarProperties: boolean;
  setShowsTaskbarProperties: (isOpen: boolean) => void;
}

export const useOverlaysStore = create<OverlayState>((set) => ({
  powerDialog: null,
  setPowerDialog: (powerDialog) => set({ powerDialog }),
  showsTaskbarProperties: false,
  setShowsTaskbarProperties: (showsTaskbarProperties) => set({ showsTaskbarProperties }),
}));
