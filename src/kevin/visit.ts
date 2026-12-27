/** Où en est l'ordinateur de Kévin : on s'assoit chez lui, dans sa chambre. */
import { createVisit } from '@/common/guests/visit';
import type { Report } from './verdict';

export type Letter = { kind: 'arrival' } | { kind: 'report'; report: Report; time: number } | { kind: 'site'; time: number };

export const { readVisit, changeVisit, takeLetters, withLetter, comeAgain } = createVisit<Letter>('mid-2000-pc-kevin-v1', { isHere: true, isPrepared: false, letters: [{ kind: 'arrival' }] });

/** Son père a tout vu. S'il se doute de quelque chose, il revient mercredi ; sinon, Kévin attend que vous lui en reparliez. */
export const finish = (report: Report, time: number): void =>
  changeVisit({ isHere: report.outcome === 'caught', isPrepared: false, letters: withLetter({ kind: 'report', report, time }) });
