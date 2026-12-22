import type { Contact } from '@/common/stores/contactsStore';

/** Chiffres d'un numéro, l'indicatif de la France ramené au 0. */
export const digitsOf = (number: string): string =>
  number
    .replace(/[^\d+*#]/g, '')
    .replace(/^(\+|00)33/, '0')
    .replace(/\+/g, '');

/** L'horloge parlante. */
export const CLOCK = '3699';

/** Numéro complet : dix chiffres, ou un numéro court à quatre. */
export const isReachable = (number: string): boolean => /^(0[1-9]\d{8}|3\d{3}|10\d{2})$/.test(digitsOf(number));

export const findCallee = (number: string, contacts: Contact[]): Contact | null => {
  const digits = digitsOf(number);
  if (!digits) return null;
  return contacts.find(({ homePhone, workPhone }) => [homePhone, workPhone].some((phone) => phone && digitsOf(phone) === digits)) ?? null;
};

export type Outcome = 'answer' | 'busy' | 'noAnswer' | 'unavailable';

/**
 * Ce que donne un appel. Les contacts et l'horloge parlante décrochent ;
 * ailleurs, c'est occupé ou personne ne répond, et rappeler change la donne.
 */
export const outcomeOf = (number: string, contacts: Contact[], attempt: number): Outcome => {
  if (findCallee(number, contacts) || digitsOf(number) === CLOCK) return 'answer';
  if (!isReachable(number)) return 'unavailable';
  const sum = [...digitsOf(number)].reduce((total, digit) => total + Number(digit), attempt);
  return sum % 2 === 0 ? 'busy' : 'noAnswer';
};

/** Durée d'un appel : « 0:07 », « 12:30 ». */
export const formatDuration = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Le dernier numéro d'abord, chacun une fois. */
export const withRedial = <T extends { address: string }>(list: T[], entry: T): T[] => [entry, ...list.filter(({ address }) => address !== entry.address)].slice(0, 10);

/** Échange une ligne avec sa voisine ; hors de la liste, rien ne bouge. */
export const moveItem = <T,>(list: T[], index: number, step: 1 | -1): T[] => {
  const target = index + step;
  if (index < 0 || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};
