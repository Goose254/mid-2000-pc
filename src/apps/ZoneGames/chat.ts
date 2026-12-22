/** Conversation des jeux de la Zone : des phrases toutes faites, que chacun lit dans sa langue. */
import type { ZoneGame } from './zoneSettings';

const COMMON = [
  'niceTry', 'goodJob', 'goodGame', 'goodLuck', 'yourTurn', 'thinking', 'again', 'yes', 'no', 'hello', 'bye', 'thanks', 'welcome', 'lucky',
  'brb', 'back', 'stillThere', 'mustGo', 'zone', 'smile', 'sad', 'hmm', 'oops', 'ouch',
] as const;
const SPADES = ['niceNil', 'niceCover', 'niceHand', 'thanksPartner', 'myFault'] as const;
const BACKGAMMON = ['goodMove', 'niceRoll', 'notAgain'] as const;

export type Phrase = (typeof COMMON)[number] | (typeof SPADES)[number] | (typeof BACKGAMMON)[number];

/** Liste offerte au joueur : les phrases communes, puis celles du jeu. */
export const phrasesOf = (game: ZoneGame): readonly Phrase[] => [...COMMON, ...(game === 'spades' ? SPADES : BACKGAMMON)];

const REPLIES: Partial<Record<Phrase, readonly Phrase[]>> = {
  niceTry: ['thanks', 'hmm'],
  goodJob: ['thanks', 'smile'],
  goodGame: ['thanks', 'goodGame'],
  goodLuck: ['goodLuck', 'thanks'],
  yourTurn: ['thinking'],
  again: ['yes'],
  hello: ['hello'],
  bye: ['bye'],
  thanks: ['welcome'],
  brb: ['yes'],
  back: ['smile'],
  stillThere: ['yes', 'thinking'],
  mustGo: ['bye'],
  smile: ['smile'],
  sad: ['smile', 'niceTry'],
  oops: ['niceTry', 'smile'],
  ouch: ['smile', 'lucky'],
  niceNil: ['thanks'],
  niceCover: ['thanks'],
  niceHand: ['thanks', 'lucky'],
  thanksPartner: ['welcome'],
  myFault: ['niceTry', 'smile'],
  goodMove: ['thanks', 'smile'],
  niceRoll: ['lucky', 'thanks'],
  notAgain: ['smile', 'lucky'],
};

/** Ce qui fait parler un adversaire, et ses chances de le faire. */
const EVENTS = {
  start: { odds: 0.6, phrases: ['hello', 'goodLuck'] },
  hit: { odds: 0.35, phrases: ['ouch', 'oops', 'notAgain'] },
  luckyRoll: { odds: 0.35, phrases: ['niceRoll', 'hmm'] },
  made: { odds: 0.35, phrases: ['thanksPartner', 'goodJob'] },
  failed: { odds: 0.4, phrases: ['myFault', 'oops'] },
  nil: { odds: 0.8, phrases: ['niceNil'] },
  waiting: { odds: 1, phrases: ['yourTurn', 'stillThere'] },
  won: { odds: 0.7, phrases: ['goodGame', 'niceTry'] },
  lost: { odds: 0.7, phrases: ['goodGame', 'goodJob'] },
} as const satisfies Record<string, { odds: number; phrases: readonly Phrase[] }>;

export type ChatEvent = keyof typeof EVENTS;

const pick = <T>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)];

/** Réponse à une phrase, ou `null` : tout le monde n'est pas bavard. */
export const replyTo = (phrase: Phrase, random: () => number = Math.random): Phrase | null => {
  const replies = REPLIES[phrase];
  return replies && random() < 0.8 ? pick(replies, random) : null;
};

export const reactTo = (event: ChatEvent, random: () => number = Math.random): Phrase | null => {
  const { odds, phrases } = EVENTS[event];
  return random() < odds ? pick<Phrase>(phrases, random) : null;
};
