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

/** Où un glissement se termine : un dossier, ou la Corbeille. */
export type DropTarget = { kind: 'folder'; path: string } | { kind: 'trash' };

/**
 * Cible sous le pointeur. Un élément reçoit des fichiers s'il porte
 * `data-drop-path` (chemin du dossier) ou `data-drop-trash`.
 */
export const findDropTarget = (x: number, y: number): DropTarget | null => {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-path], [data-drop-trash], [data-window-id]');
  if (!element) return null;
  if (element.dataset.dropTrash !== undefined) return { kind: 'trash' };
  return element.dataset.dropPath ? { kind: 'folder', path: element.dataset.dropPath } : null;
};
