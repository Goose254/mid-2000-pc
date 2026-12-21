import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-taskbar-v1';

export interface TaskbarSettings {
  locked: boolean;
  autoHide: boolean;
  /** Les fenêtres d'une même application partagent un bouton quand la place manque. */
  groupSimilar: boolean;
  showQuickLaunch: boolean;
  showClock: boolean;
}

const DEFAULTS: TaskbarSettings = {
  locked: true,
  autoHide: false,
  groupSimilar: true,
  showQuickLaunch: true,
  showClock: true,
};

interface TaskbarSettingsState {
  settings: TaskbarSettings;
  change: (changes: Partial<TaskbarSettings>) => void;
}

/** « Propriétés de la Barre des tâches », conservées d'une visite à l'autre. */
export const useTaskbarSettingsStore = create<TaskbarSettingsState>((set, get) => ({
  settings: { ...DEFAULTS, ...(readStored(STORAGE_KEY) as Partial<TaskbarSettings> | null) },
  change: (changes) => {
    const settings = { ...get().settings, ...changes };
    writeStored(STORAGE_KEY, settings);
    set({ settings });
  },
}));
