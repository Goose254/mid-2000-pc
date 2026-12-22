import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-recent-v1';
/** Longueur de la liste du menu Démarrer. */
const LIMIT = 15;

interface RecentDocumentsState {
  /** Chemins, le plus récent en tête. */
  paths: string[];
  add: (path: string) => void;
  clear: () => void;
}

const load = (): string[] => {
  const stored = readStored(STORAGE_KEY);
  return Array.isArray(stored) ? stored.filter((path): path is string => typeof path === 'string') : [];
};

/** « Mes documents récents » : documents ouverts ou enregistrés, quel que soit le programme. */
export const useRecentDocumentsStore = create<RecentDocumentsState>((set, get) => ({
  paths: load(),
  add: (path) => {
    const paths = [path, ...get().paths.filter((other) => other.toLowerCase() !== path.toLowerCase())].slice(0, LIMIT);
    writeStored(STORAGE_KEY, paths);
    set({ paths });
  },
  clear: () => {
    writeStored(STORAGE_KEY, []);
    set({ paths: [] });
  },
}));
