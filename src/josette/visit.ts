/**
 * Où en est l'ordinateur que Mamie Josette a confié. C'est celui du bureau qui
 * s'en souvient, même quand la page montre l'autre.
 */
import { readStored, writeStored } from '@/common/utils/storage';
import type { Report, Trouble } from './verdict';

/** Ce qu'elle a écrit et qu'Outlook Express n'a pas encore reçu. */
export type Letter = { kind: 'arrival' } | { kind: 'report'; report: Report; time: number };

export interface Visit {
  /** Sa tour est posée à côté du bureau. */
  isHere: boolean;
  /** Son disque existe : la page peut devenir son ordinateur. */
  isPrepared: boolean;
  letters: Letter[];
}

const KEY = 'mid-2000-pc-josette-v1';
const FIRST: Visit = { isHere: true, isPrepared: false, letters: [{ kind: 'arrival' }] };

/** Ce qui l'empêche de s'en servir : elle le rapporte. */
export const SERIOUS = ['noBoot', 'password', 'titan', 'ads', 'bars', 'home', 'photos'] as const;

export const isRepaired = ({ troubles }: Report): boolean => !SERIOUS.some((trouble: Trouble) => troubles.includes(trouble));

export const readVisit = (): Visit => ({ ...FIRST, ...(readStored(KEY, 'bureau') as Partial<Visit> | null) });

export const changeVisit = (changes: Partial<Visit>): void => writeStored(KEY, { ...readVisit(), ...changes }, 'bureau');

/** Son courrier en attente, remis une seule fois. */
export const takeLetters = (): Letter[] => {
  const { letters } = readVisit();
  if (letters.length === 0) return letters;
  changeVisit({ letters: [] });
  // Sans stockage, rien ne retient qu'elles sont remises : elles reviendraient à chaque relève.
  return readVisit().letters.length === 0 ? letters : [];
};

/** L'ordinateur repart chez elle ; mal réparé, il revient dans l'heure, dans l'état où on l'a rendu. */
export const giveBack = (report: Report, time: number): void => {
  const isFixed = isRepaired(report);
  changeVisit({ isHere: !isFixed, isPrepared: !isFixed, letters: [...readVisit().letters.filter(({ kind }) => kind !== 'report'), { kind: 'report', report, time }] });
};

/** Kévin est repassé : son ordinateur est de nouveau là, et de nouveau malade. */
export const comeAgain = (): void => changeVisit({ isHere: true, isPrepared: false });
