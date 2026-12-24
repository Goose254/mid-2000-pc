import { create } from 'zustand';

interface FileDrag {
  icon: string;
  count: number;
  x: number;
  y: number;
  /** Une copie, et non un déplacement (Ctrl enfoncé). */
  isCopy: boolean;
}

interface FileDragState {
  drag: FileDrag | null;
  setDrag: (drag: FileDrag | null) => void;
}

/** Fichiers en cours de glissement, dessinés par `FileDragLayer`. */
export const useFileDragStore = create<FileDragState>((set) => ({
  drag: null,
  setDrag: (drag) => set({ drag }),
}));

/** Où un glissement se termine : un dossier, la Corbeille, ou un programme qui prend les fichiers. */
export type FileTarget = { kind: 'folder'; path: string } | { kind: 'trash' };
export type DropTarget = FileTarget | { kind: 'program'; accept: (paths: string[]) => void };

/** Reçu par l'élément `data-drop-files` ; `detail` porte les chemins. */
export const FILES_DROPPED = 'filesdropped';

/**
 * Cible sous le pointeur. Un élément reçoit des fichiers s'il porte
 * `data-drop-path` (chemin du dossier), `data-drop-trash` ou `data-drop-files`
 * (voir `useFileDrop`).
 */
export const findDropTarget = (x: number, y: number): DropTarget | null => {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-path], [data-drop-trash], [data-drop-files], [data-window-id]');
  if (!element) return null;
  if (element.dataset.dropTrash !== undefined) return { kind: 'trash' };
  if (element.dataset.dropFiles !== undefined) return { kind: 'program', accept: (paths) => element.dispatchEvent(new CustomEvent(FILES_DROPPED, { detail: paths })) };
  return element.dataset.dropPath ? { kind: 'folder', path: element.dataset.dropPath } : null;
};
