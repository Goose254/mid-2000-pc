import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-components-v1';

interface ComponentsState {
  /** Applications désinstallées par « Ajout/Suppression de programmes ». */
  removed: string[];
  setRemoved: (removed: string[]) => void;
}

const loadRemoved = (): string[] => {
  const stored = readStored(STORAGE_KEY);
  return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
};

/**
 * Composants de Windows retirés : ils quittent le menu Démarrer et le Bureau,
 * et ne se lancent plus.
 */
export const useComponentsStore = create<ComponentsState>((set) => ({
  removed: loadRemoved(),
  setRemoved: (removed) => {
    writeStored(STORAGE_KEY, removed);
    set({ removed });
  },
}));

export const isInstalled = (appId: string): boolean => !useComponentsStore.getState().removed.includes(appId);
