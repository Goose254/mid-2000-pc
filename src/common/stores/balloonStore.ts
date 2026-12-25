import { create } from 'zustand';
import { playSound } from '../sound/playSound';
import { onSessionReset } from '../session';
import { useShellStore } from './shellStore';

export interface Balloon {
  /** Icône de la zone de notification que la bulle désigne (`data-tray`). */
  anchor: string;
  title: string;
  text: string;
  icon?: 'info' | 'warning' | 'error';
  onClick?: () => void;
}

interface BalloonState {
  balloon: Balloon | null;
  waiting: Balloon[];
  show: (balloon: Balloon) => void;
  /** Ferme la bulle ; la suivante attend son tour. */
  close: () => void;
  /** Oublie les bulles d'une icône qui disparaît. */
  dismiss: (anchor: string) => void;
}

/** Bulles de la zone de notification, une à la fois. */
export const useBalloonStore = create<BalloonState>((set, get) => ({
  balloon: null,
  waiting: [],
  show: (balloon) => {
    // Sans barre des tâches, il n'y a pas d'icône d'où la sortir : elle est perdue.
    if (!useShellStore.getState().isRunning) return;
    if (get().balloon) {
      set({ waiting: [...get().waiting, balloon] });
      return;
    }
    set({ balloon });
    playSound('balloon');
  },
  close: () => {
    const [next, ...waiting] = get().waiting;
    set({ balloon: next ?? null, waiting });
    if (next) playSound('balloon');
  },
  dismiss: (anchor) => {
    set({ waiting: get().waiting.filter((balloon) => balloon.anchor !== anchor) });
    if (get().balloon?.anchor === anchor) get().close();
  },
}));

onSessionReset(() => useBalloonStore.setState({ balloon: null, waiting: [] }));
