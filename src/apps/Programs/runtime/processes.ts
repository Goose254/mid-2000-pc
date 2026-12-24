import type { ProgramProcess } from './ProgramProcess';

/** Programmes en cours, par pid. */
export const runningPrograms = new Map<string, ProgramProcess>();
