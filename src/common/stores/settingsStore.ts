import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

export interface SettingsState<T> {
  settings: T;
  change: (changes: Partial<T>) => void;
}

/** Store de réglages, conservés dans le navigateur d'une visite à l'autre. */
export const createSettingsStore = <T extends object>(storageKey: string, defaults: T) =>
  create<SettingsState<T>>((set, get) => ({
    settings: { ...defaults, ...(readStored(storageKey) as Partial<T> | null) },
    change: (changes) => {
      const settings = { ...get().settings, ...changes };
      writeStored(storageKey, settings);
      set({ settings });
    },
  }));

export type SettingsStore<T extends object> = ReturnType<typeof createSettingsStore<T>>;
