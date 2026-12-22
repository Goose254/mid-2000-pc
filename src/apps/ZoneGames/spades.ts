/**
 * Règles d'Atout Pique, sans affichage. Le siège 0 est l'utilisateur ; on tourne dans le sens
 * des aiguilles (0 en bas, 1 à gauche, 2 en face, 3 à droite) et ceux qui se font face font équipe.
 */
import { Card, rankOf, shuffledDeck, suitOf } from '@/apps/Solitaire/game';

export const SPADES = 3;
/** Contrat à zéro pli annoncé avant de voir ses cartes. */
export const DOUBLE_NIL = -1;
export const WINNING_SCORE = 500;
export const LOSING_SCORE = -200;
const BAG_LIMIT = 10;
const BAG_PENALTY = 100;

export type Bid = number;

/** Compte d'une équipe à la fin d'une levée. */
export interface TeamScore {
  tricks: number;
  bid: number;
  bags: number;
  contract: number;
  bonus: number;
  nil: number;
  penalty: number;
  total: number;
}

export interface HandRecord {
  bids: Bid[];
  taken: number[];
  teams: [TeamScore, TeamScore];
}

export interface Play {
  seat: number;
  card: Card;
}

export interface SpadesGame {
  dealer: number;
  hands: Card[][];
  phase: 'bidding' | 'playing' | 'handOver' | 'gameOver';
  turn: number;
  bids: (Bid | null)[];
  trick: Play[];
  lastTrick: Play[];
  /** Cartes déjà ramassées : ce qu'un joueur attentif retient. */
  seen: Card[];
  /** Couleurs que chacun n'a plus, pour avoir coupé ou défaussé dessus. */
  voids: boolean[][];
  taken: number[];
  isBroken: boolean;
  scores: [number, number];
  bags: [number, number];
  history: HandRecord[];
}

/** L'as est la plus forte carte. */
export const strength = (card: Card): number => (rankOf(card) === 1 ? 14 : rankOf(card));
export const teamOf = (seat: number): 0 | 1 => (seat % 2 === 0 ? 0 : 1);
export const isNil = (bid: Bid | null): boolean => bid === 0 || bid === DOUBLE_NIL;

/** Pique, cœur, trèfle, carreau : les couleurs alternent, la plus forte à gauche. */
const SUIT_ORDER = [3, 2, 0, 1];
export const sortHand = (hand: Card[]): Card[] =>
  [...hand].sort((a, b) => SUIT_ORDER.indexOf(suitOf(a)) - SUIT_ORDER.indexOf(suitOf(b)) || strength(b) - strength(a));

export const dealHand = (
  previous?: Pick<SpadesGame, 'dealer' | 'scores' | 'bags' | 'history'>,
  deck: Card[] = shuffledDeck(),
  dealer = previous ? (previous.dealer + 1) % 4 : Math.floor(Math.random() * 4)
): SpadesGame => ({
  dealer,
  hands: [0, 1, 2, 3].map((seat) => sortHand(deck.slice(seat * 13, seat * 13 + 13))),
  phase: 'bidding',
  turn: (dealer + 1) % 4,
  bids: [null, null, null, null],
  trick: [],
  lastTrick: [],
  seen: [],
  voids: [0, 1, 2, 3].map(() => [false, false, false, false]),
  taken: [0, 0, 0, 0],
  isBroken: false,
  scores: previous?.scores ?? [0, 0],
  bags: previous?.bags ?? [0, 0],
  history: previous?.history ?? [],
});

export const placeBid = (game: SpadesGame, bid: Bid): SpadesGame => {
  const bids = game.bids.map((other, seat) => (seat === game.turn ? bid : other));
  return { ...game, bids, turn: (game.turn + 1) % 4, phase: bids.includes(null) ? 'bidding' : 'playing' };
};

export type Illegal = 'follow' | 'spades';

/** Ce qui empêche le joueur dont c'est le tour de poser cette carte, ou `null`. */
export const whyIllegal = (game: SpadesGame, card: Card): Illegal | null => {
  const hand = game.hands[game.turn];
  if (game.trick.length === 0) return suitOf(card) === SPADES && !game.isBroken && hand.some((other) => suitOf(other) !== SPADES) ? 'spades' : null;
  const led = suitOf(game.trick[0].card);
  return suitOf(card) !== led && hand.some((other) => suitOf(other) === led) ? 'follow' : null;
};

export const legalCards = (game: SpadesGame): Card[] => game.hands[game.turn].filter((card) => whyIllegal(game, card) === null);

/** `card` l'emporte sur `best`, la meilleure du pli jusque-là. */
export const beats = (card: Card, best: Card): boolean =>
  suitOf(card) === suitOf(best) ? strength(card) > strength(best) : suitOf(card) === SPADES;

export const trickWinner = (trick: Play[]): Play => trick.reduce((best, play) => (beats(play.card, best.card) ? play : best));

export const playCard = (game: SpadesGame, card: Card): SpadesGame => {
  const led = game.trick.length > 0 ? suitOf(game.trick[0].card) : suitOf(card);
  const isVoid = suitOf(card) !== led;
  return {
    ...game,
    hands: game.hands.map((hand, seat) => (seat === game.turn ? hand.filter((other) => other !== card) : hand)),
    trick: [...game.trick, { seat: game.turn, card }],
    voids: isVoid ? game.voids.map((suits, seat) => (seat === game.turn ? suits.map((known, suit) => known || suit === led) : suits)) : game.voids,
    turn: (game.turn + 1) % 4,
    isBroken: game.isBroken || suitOf(card) === SPADES,
  };
};

/** Compte de l'équipe : les plis d'un contrat à zéro ne servent pas au partenaire, ce sont des paniers. */
export const scoreTeam = (bids: Bid[], taken: number[], bagsBefore: number): TeamScore => {
  const bid = bids.reduce((sum, value) => sum + (isNil(value) ? 0 : value), 0);
  const useful = taken.reduce((sum, tricks, player) => sum + (isNil(bids[player]) ? 0 : tricks), 0);
  const tricks = taken[0] + taken[1];
  const isMade = useful >= bid;
  const bags = tricks - useful + (isMade ? useful - bid : 0);
  const nil = bids.reduce((sum, value, player) => {
    if (!isNil(value)) return sum;
    const stake = value === DOUBLE_NIL ? 200 : 100;
    return sum + (taken[player] === 0 ? stake : -stake);
  }, 0);
  const penalty = -BAG_PENALTY * (Math.floor((bagsBefore + bags) / BAG_LIMIT) - Math.floor(bagsBefore / BAG_LIMIT));
  const contract = (isMade ? 10 : -10) * bid || 0;
  return { tricks, bid, bags, contract, bonus: bags, nil, penalty: penalty || 0, total: contract + bags + nil + (penalty || 0) };
};

/** Équipe gagnante, ou `null` si la partie continue (égalité comprise). */
export const winnerOf = ([ours, theirs]: readonly [number, number]): 0 | 1 | null => {
  const isOver = Math.max(ours, theirs) >= WINNING_SCORE || Math.min(ours, theirs) <= LOSING_SCORE;
  if (!isOver || ours === theirs) return null;
  return ours > theirs ? 0 : 1;
};

/** Ramasse un pli complet ; au treizième, la levée se compte. */
export const collect = (game: SpadesGame): SpadesGame => {
  const { seat } = trickWinner(game.trick);
  const taken = game.taken.map((tricks, other) => tricks + (other === seat ? 1 : 0));
  const next: SpadesGame = { ...game, trick: [], lastTrick: game.trick, seen: [...game.seen, ...game.trick.map(({ card }) => card)], turn: seat, taken };
  if (next.hands.some((hand) => hand.length > 0)) return next;

  const bids = game.bids.map((bid) => bid ?? 0);
  const score = (team: 0 | 1) => scoreTeam([bids[team], bids[team + 2]], [taken[team], taken[team + 2]], game.bags[team]);
  const teams: [TeamScore, TeamScore] = [score(0), score(1)];
  const scores: [number, number] = [game.scores[0] + teams[0].total, game.scores[1] + teams[1].total];
  return {
    ...next,
    scores,
    bags: [(game.bags[0] + teams[0].bags) % BAG_LIMIT, (game.bags[1] + teams[1].bags) % BAG_LIMIT],
    history: [...game.history, { bids, taken, teams }],
    phase: winnerOf(scores) === null ? 'handOver' : 'gameOver',
  };
};
