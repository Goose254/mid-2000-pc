/**
 * Copies et déplacements vus par l'utilisateur : la question posée quand un nom
 * est déjà pris, le papier qui vole pendant qu'un disque lent travaille, et le
 * menu du glissement au bouton droit. `FileJobsLayer` les dessine.
 */
import { create } from 'zustand';
import { useFsStore } from '../fs/fsStore';
import { isRemovable, mediumIn, occupiedBytes } from '../fs/media';
import { conflictsIn, transferFiles } from '../fs/operations';
import { splitPath } from '../fs/paths';
import { playDriveNoise } from '../sound/driveNoise';
import { onSessionReset } from '../session';
import { tried } from '../tips/triedStore';

export type TransferOp = 'copy' | 'move';

export interface FileJob {
  id: number;
  paths: string[];
  dir: string;
  op: TransferOp;
  /** Noms déjà pris, à trancher un par un. */
  conflicts: string[];
  replacing: string[];
  /** Durée de l'opération en cours (ms) ; `null` pendant les questions. */
  duration: number | null;
  /** Reçoit l'erreur à montrer, ou `null` si tout est passé. */
  onDone: (error: string | null) => void;
}

interface DropMenu {
  x: number;
  y: number;
  paths: string[];
  dir: string;
  onDone: (error: string | null) => void;
}

interface FileJobsState {
  jobs: FileJob[];
  dropMenu: DropMenu | null;
  setDropMenu: (menu: DropMenu | null) => void;
  /** Répond à la question en cours. */
  answer: (id: number, answer: 'yes' | 'all' | 'no' | 'cancel') => void;
  /** L'opération a eu le temps de se faire : ses fichiers arrivent. */
  finish: (id: number) => void;
}

/** Octets par seconde, sans quoi une disquette irait aussi vite que le disque dur. */
const SPEED: Record<string, number> = { 'A:': 60_000, 'D:': 3_000_000, 'E:': 4_000_000, 'C:': 40_000_000 };
/** Le réseau à 100 Mbit/s. */
const NETWORK_SPEED = 10_000_000;
const speedOf = (path: string): number => SPEED[splitPath(path).drive] ?? NETWORK_SPEED;
/** Le temps que le lecteur trouve le fichier. */
const SEEK_MS = 700;
const MAX_MS = 12_000;
/** En dessous, la fenêtre n'aurait pas le temps de s'ouvrir. */
const MIN_SHOWN_MS = 600;

const isSlow = (path: string): boolean => splitPath(path).drive in SPEED && isRemovable(path);

const durationOf = (paths: string[], dir: string): number => {
  const fs = useFsStore.getState();
  return Math.min(
    MAX_MS,
    paths.reduce((sum, path) => {
      const node = fs.node(path);
      const speed = Math.min(speedOf(path), speedOf(dir));
      return sum + (node ? (occupiedBytes(node) / speed) * 1000 : 0) + (isSlow(path) || isSlow(dir) ? SEEK_MS : 0);
    }, 0)
  );
};

let lastId = 0;

export const useFileJobsStore = create<FileJobsState>((set, get) => {
  const update = (id: number, changes: Partial<FileJob>) => set({ jobs: get().jobs.map((job) => (job.id === id ? { ...job, ...changes } : job)) });
  const drop = (id: number) => set({ jobs: get().jobs.filter((job) => job.id !== id) });
  /** Plus de question en suspens : on y va, avec une fenêtre si c'est long. */
  const start = (job: FileJob) => {
    const duration = durationOf(job.paths, job.dir);
    if (duration < MIN_SHOWN_MS) get().finish(job.id);
    else {
      if ([job.dir, ...job.paths].some((path) => splitPath(path).drive === 'A:')) playDriveNoise('floppy');
      update(job.id, { duration });
    }
  };
  return {
    jobs: [],
    dropMenu: null,
    setDropMenu: (dropMenu) => set({ dropMenu }),
    answer: (id, answer) => {
      const job = get().jobs.find((candidate) => candidate.id === id);
      if (!job) return;
      const [current, ...rest] = job.conflicts;
      if (answer === 'cancel') {
        drop(id);
        return;
      }
      const next: FileJob = {
        ...job,
        conflicts: answer === 'all' ? [] : rest,
        replacing: answer === 'all' ? [...job.replacing, ...job.conflicts] : answer === 'yes' ? [...job.replacing, current] : job.replacing,
        paths: answer === 'no' ? job.paths.filter((path) => path !== current) : job.paths,
      };
      update(id, next);
      if (next.conflicts.length > 0) return;
      if (next.paths.length === 0) drop(id);
      else start(next);
    },
    finish: (id) => {
      const job = get().jobs.find((candidate) => candidate.id === id);
      if (!job) return;
      drop(id);
      const failure = transferFiles(job.paths, job.dir, job.op, job.replacing);
      if (failure && splitPath(job.dir).drive === 'A:' && !mediumIn(useFsStore.getState().media, 'A:')) tried('disquette-retiree');
      job.onDone(failure);
    },
  };
});

onSessionReset(() => useFileJobsStore.setState({ jobs: [], dropMenu: null }));

/** Copie ou déplace des éléments, comme `transferFiles`, en montrant ce qui se passe. */
export const startTransfer = (paths: string[], dir: string, op: TransferOp, onDone: FileJob['onDone']): void => {
  if (paths.length === 0) return;
  const id = ++lastId;
  const conflicts = conflictsIn(paths, dir);
  const job: FileJob = { id, paths, dir, op, conflicts, replacing: [], duration: null, onDone };
  const duration = durationOf(paths, dir);
  // Le cas courant n'a rien à montrer.
  if (conflicts.length === 0 && duration < MIN_SHOWN_MS) {
    onDone(transferFiles(paths, dir, op));
    return;
  }
  if (conflicts.length === 0 && splitPath(dir).drive === 'A:') playDriveNoise('floppy');
  useFileJobsStore.setState((state) => ({ jobs: [...state.jobs, { ...job, duration: conflicts.length === 0 ? duration : null }] }));
};

/** Ce que fait un glissement : copie d'un lecteur à l'autre, déplacement sinon ; Ctrl et Maj imposent l'un ou l'autre. */
export const dropOperation = (paths: string[], dir: string, { ctrlKey, shiftKey }: { ctrlKey: boolean; shiftKey: boolean }): TransferOp => {
  if (ctrlKey) return 'copy';
  if (shiftKey) return 'move';
  return paths.some((path) => splitPath(path).drive !== splitPath(dir).drive) ? 'copy' : 'move';
};


