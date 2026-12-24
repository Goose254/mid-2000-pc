import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';
import { tried } from '../tips/triedStore';

/** Réglages de « Options des dossiers », valables pour le bureau et l'Explorateur. */
export interface FolderOptions {
  /** Volet bleu des tâches ; sinon, dossiers classiques. */
  commonTasks: boolean;
  /** Chaque dossier s'ouvre dans sa propre fenêtre. */
  ownWindow: boolean;
  /** Un simple clic ouvre, le survol sélectionne. */
  singleClick: boolean;
  showHidden: boolean;
  hideExtensions: boolean;
  pathInAddressBar: boolean;
  pathInTitleBar: boolean;
  /** Panneau de configuration en icônes, sans catégories. */
  classicControlPanel: boolean;
}

/** Réglages d'origine de Windows XP. */
export const DEFAULT_FOLDER_OPTIONS: FolderOptions = {
  commonTasks: true,
  ownWindow: false,
  singleClick: false,
  showHidden: false,
  hideExtensions: true,
  pathInAddressBar: true,
  pathInTitleBar: false,
  classicControlPanel: false,
};

const STORAGE_KEY = 'mid-2000-pc-folder-options-v1';

interface FolderOptionsState {
  options: FolderOptions;
  setOptions: (options: FolderOptions) => void;
}

export const useFolderOptionsStore = create<FolderOptionsState>((set) => ({
  options: { ...DEFAULT_FOLDER_OPTIONS, ...(readStored(STORAGE_KEY) as Partial<FolderOptions> | null) },
  setOptions: (options) => {
    set({ options });
    writeStored(STORAGE_KEY, options);
    if (options.singleClick) tried('simple-clic');
    if (options.showHidden) tried('fichiers-caches');
  },
}));
