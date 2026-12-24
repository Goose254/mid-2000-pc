import { create } from 'zustand';

/** Ce que le Gestionnaire des tâches mesure d'un programme qui tourne dans son propre fil. */
export interface ProcessState {
  /** Titre de la fenêtre, sans « (Ne répond pas) ». */
  title?: string;
  isHung: boolean;
  /** Kilo-octets. */
  memory: number;
  peakMemory: number;
  /** Part du processeur, de 0 à 99. */
  cpu: number;
}

interface ProcessesState {
  processes: Record<string, ProcessState>;
  update: (pid: string, changes: Partial<ProcessState>) => void;
  remove: (pid: string) => void;
}

const STARTING: ProcessState = { isHung: false, memory: 0, peakMemory: 0, cpu: 0 };

/** Vrais processus, par pid ; les applications du simulateur n'y sont pas. */
export const useProcessesStore = create<ProcessesState>((set) => ({
  processes: {},
  update: (pid, changes) =>
    set(({ processes }) => {
      const next = { ...STARTING, ...processes[pid], ...changes };
      return { processes: { ...processes, [pid]: { ...next, peakMemory: Math.max(next.peakMemory, next.memory) } } };
    }),
  remove: (pid) =>
    set(({ processes }) => {
      const { [pid]: gone, ...rest } = processes;
      return gone ? { processes: rest } : { processes };
    }),
}));
