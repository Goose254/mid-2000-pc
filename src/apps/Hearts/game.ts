/** Règles de la Dame de Pique (« Hearts »), sans affichage. Le joueur 0 est l'utilisateur ; on tourne dans le sens des aiguilles. */
import { Card, rankOf, shuffledDeck, suitOf } from '@/apps/Solitaire/game';

export const QUEEN_OF_SPADES: Card = 3 * 13 + 11;
const TWO_OF_CLUBS: Card = 1;
const HEARTS = 2;
const SPADES = 3;
export const PASSED = 3;
export const LOSING_SCORE = 100;

/** Décalage du joueur à qui l'on passe ses cartes : gauche, droite, en face, personne. */
export const PASS_OFFSETS = [1, 3, 2, 0] as const;

export interface HeartsGame {
  /** Numéro de la donne, à partir de 0. */
  round: number;
  hands: Card[][];
  phase: 'passing' | 'playing' | 'roundOver' | 'gameOver';
  /** Joueur dont c'est le tour. */
  turn: number;
  /** Pli en cours, dans l'ordre joué. */
  trick: { player: number; card: Card }[];
  tricksPlayed: number;
  areHeartsBroken: boolean;
  /** Points ramassés dans la donne. */
  taken: number[];
  /** Total après chaque donne terminée. */
  totals: number[][];
}

/** L'as est la plus forte carte. */
const strength = (card: Card): number => (rankOf(card) === 1 ? 14 : rankOf(card));
const byStrength = (a: Card, b: Card) => strength(a) - strength(b);
export const pointsOf = (card: Card): number => (card === QUEEN_OF_SPADES ? 13 : suitOf(card) === HEARTS ? 1 : 0);

const SUIT_ORDER = [0, 1, 3, 2];
export const sortHand = (hand: Card[]): Card[] =>
  [...hand].sort((a, b) => SUIT_ORDER.indexOf(suitOf(a)) - SUIT_ORDER.indexOf(suitOf(b)) || byStrength(a, b));

const startPlaying = (game: HeartsGame): HeartsGame => ({
  ...game,
  phase: 'playing',
  turn: game.hands.findIndex((hand) => hand.includes(TWO_OF_CLUBS)),
});

export const dealRound = (round = 0, totals: number[][] = [], deck = shuffledDeck()): HeartsGame => {
  const game: HeartsGame = {
    round,
    hands: [0, 1, 2, 3].map((player) => sortHand(deck.slice(player * 13, player * 13 + 13))),
    phase: 'passing',
    turn: 0,
    trick: [],
    tricksPlayed: 0,
    areHeartsBroken: false,
    taken: [0, 0, 0, 0],
    totals,
  };
  return PASS_OFFSETS[round % 4] === 0 ? startPlaying(game) : game;
};

/** Cartes dont un joueur simulé se débarrasse. */
export const choosePass = (hand: Card[]): Card[] => {
  const danger = (card: Card) => {
    if (card === QUEEN_OF_SPADES) return 40;
    if (suitOf(card) === SPADES) return strength(card) > 12 ? 35 : 0;
    // Une couleur courte se vide vite.
    const length = hand.filter((other) => suitOf(other) === suitOf(card)).length;
    return strength(card) + (suitOf(card) === HEARTS ? 6 : 0) + (length <= 3 ? 5 : 0);
  };
  return [...hand].sort((a, b) => danger(b) - danger(a)).slice(0, PASSED);
};

/** Échange les cartes : celles de l'utilisateur, et celles que choisissent les autres. */
export const pass = (game: HeartsGame, chosen: Card[]): HeartsGame => {
  const offset = PASS_OFFSETS[game.round % 4];
  const given = game.hands.map((hand, player) => (player === 0 ? chosen : choosePass(hand)));
  const hands = game.hands.map((hand, player) =>
    sortHand([...hand.filter((card) => !given[player].includes(card)), ...given[(player - offset + 4) % 4]])
  );
  return startPlaying({ ...game, hands });
};

export const legalCards = (game: HeartsGame, player: number): Card[] => {
  const hand = game.hands[player];
  if (game.tricksPlayed === 0 && game.trick.length === 0) return hand.filter((card) => card === TWO_OF_CLUBS);
  if (game.trick.length === 0) {
    const others = hand.filter((card) => suitOf(card) !== HEARTS);
    return game.areHeartsBroken || others.length === 0 ? hand : others;
  }
  const led = suitOf(game.trick[0].card);
  const following = hand.filter((card) => suitOf(card) === led);
  if (following.length > 0) return following;
  // Pas de points au premier pli, sauf à n'avoir que cela.
  const harmless = hand.filter((card) => pointsOf(card) === 0);
  return game.tricksPlayed === 0 && harmless.length > 0 ? harmless : hand;
};

export const trickWinner = (trick: HeartsGame['trick']): number => {
  const led = suitOf(trick[0].card);
  return trick.reduce((best, play) => (suitOf(play.card) === led && strength(play.card) > strength(best.card) ? play : best)).player;
};

export const play = (game: HeartsGame, card: Card): HeartsGame => ({
  ...game,
  hands: game.hands.map((hand, player) => (player === game.turn ? hand.filter((other) => other !== card) : hand)),
  trick: [...game.trick, { player: game.turn, card }],
  turn: (game.turn + 1) % 4,
  areHeartsBroken: game.areHeartsBroken || suitOf(card) === HEARTS,
});

/** Points de la donne : tout ramasser en donne 26 aux trois autres. */
export const roundPoints = (taken: number[]): number[] => {
  const shooter = taken.indexOf(26);
  return shooter < 0 ? taken : taken.map((_, player) => (player === shooter ? 0 : 26));
};

/** Ramasse un pli complet ; au treizième, la donne se compte. */
export const collect = (game: HeartsGame): HeartsGame => {
  const winner = trickWinner(game.trick);
  const points = game.trick.reduce((sum, { card }) => sum + pointsOf(card), 0);
  const next: HeartsGame = {
    ...game,
    trick: [],
    turn: winner,
    tricksPlayed: game.tricksPlayed + 1,
    taken: game.taken.map((score, player) => (player === winner ? score + points : score)),
  };
  if (next.tricksPlayed < 13) return next;
  const before = game.totals.at(-1) ?? [0, 0, 0, 0];
  const totals = [...game.totals, roundPoints(next.taken).map((score, player) => score + before[player])];
  return { ...next, totals, phase: totals.at(-1)!.some((score) => score >= LOSING_SCORE) ? 'gameOver' : 'roundOver' };
};

/** Carte que joue un adversaire simulé. */
export const chooseCard = (game: HeartsGame): Card => {
  const player = game.turn;
  const cards = [...legalCards(game, player)].sort(byStrength);
  const lowest = cards[0];
  const highest = cards[cards.length - 1];
  if (game.trick.length === 0) {
    // Entamer bas, sans offrir la dame de pique.
    const safe = cards.filter((card) => suitOf(card) !== SPADES || strength(card) < 12);
    return safe[0] ?? lowest;
  }
  const led = suitOf(game.trick[0].card);
  if (suitOf(lowest) !== led) {
    // À court de la couleur demandée : se débarrasser du pire.
    if (cards.includes(QUEEN_OF_SPADES)) return QUEEN_OF_SPADES;
    const hearts = cards.filter((card) => suitOf(card) === HEARTS);
    return hearts.at(-1) ?? highest;
  }
  const best = Math.max(...game.trick.filter(({ card }) => suitOf(card) === led).map(({ card }) => strength(card)));
  const under = cards.filter((card) => strength(card) < best);
  if (under.includes(QUEEN_OF_SPADES)) return QUEEN_OF_SPADES;
  const isLast = game.trick.length === 3;
  const isFree = game.trick.every(({ card }) => pointsOf(card) === 0);
  if (isLast && isFree) return [...cards].reverse().find((card) => card !== QUEEN_OF_SPADES) ?? highest;
  if (under.length > 0) return under[under.length - 1];
  const winning = cards.filter((card) => card !== QUEEN_OF_SPADES);
  return (isLast ? winning[winning.length - 1] : winning[0]) ?? lowest;
};
