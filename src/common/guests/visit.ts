/**
 * Où en est l'ordinateur de quelqu'un d'autre, que l'on vous a confié. C'est
 * celui du bureau qui s'en souvient, même quand la page montre l'autre.
 */
import { readStored, writeStored } from '@/common/utils/storage';

export interface Visit<Letter> {
  /** On peut encore s'en servir. */
  isHere: boolean;
  /** Son disque existe : la page peut devenir cet ordinateur. */
  isPrepared: boolean;
  /** Ce que son propriétaire a écrit et qu'Outlook Express n'a pas encore reçu. */
  letters: Letter[];
}

export const createVisit = <Letter extends { kind: string }>(key: string, first: Visit<Letter>) => {
  const readVisit = (): Visit<Letter> => ({ ...first, ...(readStored(key, 'bureau') as Partial<Visit<Letter>> | null) });
  const changeVisit = (changes: Partial<Visit<Letter>>): void => writeStored(key, { ...readVisit(), ...changes }, 'bureau');
  return {
    readVisit,
    changeVisit,
    /** Son courrier en attente, remis une seule fois. */
    takeLetters: (): Letter[] => {
      const { letters } = readVisit();
      if (letters.length === 0) return letters;
      changeVisit({ letters: [] });
      // Sans stockage, rien ne retient qu'elles sont remises : elles reviendraient à chaque relève.
      return readVisit().letters.length === 0 ? letters : [];
    },
    /** Une lettre de plus ; elle remplace la précédente de la même sorte. */
    withLetter: (letter: Letter): Letter[] => [...readVisit().letters.filter(({ kind }) => kind !== letter.kind), letter],
    /** Il est de nouveau là, et tout est à refaire. */
    comeAgain: (): void => changeVisit({ isHere: true, isPrepared: false }),
  };
};
