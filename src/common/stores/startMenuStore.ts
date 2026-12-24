import { create } from 'zustand';
import type { PropertiesTab } from '@/apps/Explorer/useExplorer';

/** Boîte ouverte depuis un menu contextuel du menu Démarrer, déjà refermé. */
export type StartMenuDialog =
  | { kind: 'rename'; path: string }
  | { kind: 'properties'; path: string; tab?: PropertiesTab }
  | { kind: 'runAs'; open: () => void }
  | { kind: 'message'; title: string; text: string; icon: 'info' | 'warning' | 'error'; onConfirm?: () => void };

export interface StartMenuState {
  isStartMenuVisible: boolean;
  toggleStartMenu: () => void;
  dialog: StartMenuDialog | null;
  setDialog: (dialog: StartMenuDialog | null) => void;
}

export const useStartMenuStore = create<StartMenuState>((set) => ({
  isStartMenuVisible: false,
  toggleStartMenu: () => set((state) => ({ isStartMenuVisible: !state.isStartMenuVisible })),
  dialog: null,
  setDialog: (dialog) => set({ dialog }),
}));
