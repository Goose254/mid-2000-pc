import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

const MAX_HISTORY_ENTRIES = 12;
const STORAGE_KEY = 'mid-2000-pc-run-history-v1';

const loadHistory = (): string[] => {
  const stored = readStored(STORAGE_KEY);
  return Array.isArray(stored) ? stored.filter((entry) => typeof entry === 'string') : [];
};

interface RunDialogState {
  history: string[];
  addHistoryEntry: (entry: string) => void;
}

export const useRunDialogStore = create<RunDialogState>((set) => ({
  history: loadHistory(),
  addHistoryEntry: (entry) =>
    set((state) => {
      const normalizedEntry = entry.trim();
      if (!normalizedEntry) return state;

      const uniqueHistory = state.history.filter(
        (historyEntry) => historyEntry.toLowerCase() !== normalizedEntry.toLowerCase()
      );

      const history = [normalizedEntry, ...uniqueHistory].slice(0, MAX_HISTORY_ENTRIES);
      writeStored(STORAGE_KEY, history);
      return { history };
    }),
}));
