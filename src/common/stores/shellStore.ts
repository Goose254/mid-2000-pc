import { create } from 'zustand';

/** `explorer.exe` : le Bureau, la barre des tâches et les fenêtres de dossiers, en un seul programme. */
export const SHELL_APP = 'explorer.exe';
/** Son pid dans le Gestionnaire des tâches et l'Invite de commandes, quel que soit le nombre de dossiers ouverts. */
export const SHELL_PID = 'explorer-shell';

interface ShellState {
  /** Sans lui, il ne reste à l'écran que le papier peint et les fenêtres des autres programmes. */
  isRunning: boolean;
}

export const useShellStore = create<ShellState>(() => ({ isRunning: true }));
