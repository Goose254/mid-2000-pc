import { create } from 'zustand';
import { onSessionReset } from '../session';

export interface FileClipboard {
  /** Chemins des éléments copiés ou coupés. */
  paths: string[];
  op: 'copy' | 'cut';
}

interface FileClipboardState {
  clipboard: FileClipboard | null;
  setClipboard: (clipboard: FileClipboard | null) => void;
}

/** Presse-papiers de fichiers, partagé par le bureau et toutes les fenêtres de l'Explorateur. */
export const useFileClipboardStore = create<FileClipboardState>((set) => ({
  clipboard: null,
  setClipboard: (clipboard) => set({ clipboard }),
}));

onSessionReset(() => useFileClipboardStore.setState({ clipboard: null }));

/** Un élément coupé s'affiche estompé jusqu'au collage. */
export const isCutPath = (clipboard: FileClipboard | null, path: string | null): boolean =>
  clipboard?.op === 'cut' && path !== null && clipboard.paths.includes(path);
