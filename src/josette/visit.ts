/** Où en est l'ordinateur que Mamie Josette a confié. */
import { createVisit } from '@/common/guests/visit';
import type { Report, Trouble } from './verdict';

export type Letter = { kind: 'arrival' } | { kind: 'report'; report: Report; time: number };

/** Sa tour est posée à côté du bureau dès le premier jour. */
export const { readVisit, changeVisit, takeLetters, withLetter, comeAgain } = createVisit<Letter>('mid-2000-pc-josette-v1', { isHere: true, isPrepared: false, letters: [{ kind: 'arrival' }] });

/** Ce qui l'empêche de s'en servir : elle le rapporte. */
export const SERIOUS = ['noBoot', 'password', 'titan', 'ads', 'bars', 'home', 'photos'] as const;

export const isRepaired = ({ troubles }: Report): boolean => !SERIOUS.some((trouble: Trouble) => troubles.includes(trouble));

/** L'ordinateur repart chez elle ; mal réparé, il revient dans l'heure, dans l'état où on l'a rendu. */
export const giveBack = (report: Report, time: number): void => {
  const isFixed = isRepaired(report);
  changeVisit({ isHere: !isFixed, isPrepared: !isFixed, letters: withLetter({ kind: 'report', report, time }) });
};
