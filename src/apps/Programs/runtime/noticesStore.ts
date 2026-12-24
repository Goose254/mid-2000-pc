/** Boîtes que Windows montre au sujet des programmes, par-dessus leurs fenêtres. */
import { create } from 'zustand';
import type { ProgramFile } from '../exe/format';
import type { Fault } from './protocol';

export type ProgramNotice =
  | { type: 'crash'; pid: string; name: string; fault: Fault }
  /** `end` termine le programme, puis reprend ce que la fenêtre retenait (fin de session). */
  | { type: 'endProgram'; pid: string; name: string; end: () => void }
  /** « Voulez-vous exécuter ce fichier ? » : il vient d'Internet. */
  | { type: 'untrusted'; path: string; file: ProgramFile; run: () => void };

interface NoticesState {
  notices: ProgramNotice[];
  show: (notice: ProgramNotice) => void;
  close: (notice: ProgramNotice) => void;
  /** Le programme est terminé, ou répond de nouveau. */
  forget: (pid: string, type?: ProgramNotice['type']) => void;
}

const isAbout = (notice: ProgramNotice, pid: string, type?: ProgramNotice['type']): boolean =>
  notice.type !== 'untrusted' && notice.pid === pid && (type === undefined || notice.type === type);

export const useProgramNoticesStore = create<NoticesState>((set) => ({
  notices: [],
  show: (notice) =>
    set(({ notices }) => (notice.type !== 'untrusted' && notices.some((other) => isAbout(other, notice.pid, notice.type)) ? { notices } : { notices: [...notices, notice] })),
  close: (notice) => set(({ notices }) => ({ notices: notices.filter((other) => other !== notice) })),
  forget: (pid, type) => set(({ notices }) => (notices.some((notice) => isAbout(notice, pid, type)) ? { notices: notices.filter((notice) => !isAbout(notice, pid, type)) } : { notices })),
}));
