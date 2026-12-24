import { create } from 'zustand';
import { onSessionReset } from '../session';
import { tried } from '../tips/triedStore';

/** Opération de fichiers que « Annuler » sait défaire. */
export type UndoKind = 'copy' | 'move' | 'rename' | 'delete' | 'create';

interface UndoEntry {
  kind: UndoKind;
  undo: () => void;
}

interface UndoState {
  entries: UndoEntry[];
  push: (kind: UndoKind, undo: () => void) => void;
  /** Défait la dernière opération. Lève l'erreur du système de fichiers si c'est impossible. */
  undoLast: () => void;
}

const MAX_ENTRIES = 20;

/** « Annuler » de l'Explorateur et du bureau : une seule pile, comme sous Windows. */
export const useUndoStore = create<UndoState>((set, get) => ({
  entries: [],
  push: (kind, undo) => set((state) => ({ entries: [...state.entries, { kind, undo }].slice(-MAX_ENTRIES) })),
  undoLast: () => {
    const last = get().entries[get().entries.length - 1];
    if (!last) return;
    // Retirée d'abord : une opération impossible à défaire ne bloque pas les autres.
    set((state) => ({ entries: state.entries.slice(0, -1) }));
    last.undo();
    tried('annuler-operation');
  },
}));

onSessionReset(() => useUndoStore.setState({ entries: [] }));
