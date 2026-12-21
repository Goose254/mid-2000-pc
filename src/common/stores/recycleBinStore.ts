import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

/** Réglages de « Propriétés de Corbeille ». */
export interface RecycleBinOptions {
  /** Demander confirmation avant de supprimer. */
  confirmDelete: boolean;
  /** Supprimer directement, sans passer par la Corbeille. */
  bypassRecycleBin: boolean;
}

const STORAGE_KEY = 'mid-2000-pc-recycle-bin-v1';

interface RecycleBinState {
  options: RecycleBinOptions;
  setOptions: (options: RecycleBinOptions) => void;
}

export const useRecycleBinStore = create<RecycleBinState>((set) => ({
  options: {
    confirmDelete: true,
    bypassRecycleBin: false,
    ...(readStored(STORAGE_KEY) as Partial<RecycleBinOptions> | null),
  },
  setOptions: (options) => {
    set({ options });
    writeStored(STORAGE_KEY, options);
  },
}));
