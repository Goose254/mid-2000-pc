/** Règles de FreeCell, sans affichage. */
import { Card, isRed, rankOf, suitOf } from '@/apps/Solitaire/game';

export interface FreeCellGame {
  number: number;
  cells: (Card | null)[];
  /** Hauteur atteinte par chaque couleur (trèfle, carreau, cœur, pique). */
  homes: number[];
  columns: Card[][];
}

export type Spot = { kind: 'cell' | 'home' | 'column'; index: number };

export const LAST_GAME = 1_000_000;

/** Tirage de la bibliothèque C de Microsoft : une partie numérotée est la même que sous Windows. */
const microsoftRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 214013) + 2531011) & 0x7fffffff;
    return state >>> 16;
  };
};

export const dealNumber = (number: number): FreeCellGame => {
  const random = microsoftRandom(number);
  // Ordre d'origine : as de trèfle, de carreau, de cœur, de pique, puis les deux...
  const deck = Array.from({ length: 52 }, (_, index) => (index % 4) * 13 + Math.floor(index / 4));
  const columns: Card[][] = Array.from({ length: 8 }, () => []);
  for (let dealt = 0; dealt < 52; dealt++) {
    const left = 52 - dealt;
    const pick = random() % left;
    columns[dealt % 8].push(deck[pick]);
    deck[pick] = deck[left - 1];
  }
  return { number, cells: [null, null, null, null], homes: [0, 0, 0, 0], columns };
};

export const isWon = (game: FreeCellGame): boolean => game.homes.every((height) => height === 13);
export const cardsLeft = (game: FreeCellGame): number => 52 - game.homes.reduce((sum, height) => sum + height, 0);

const follows = (card: Card, onto: Card): boolean => isRed(card) !== isRed(onto) && rankOf(card) === rankOf(onto) - 1;

/** Longueur de la suite alternée au bas d'une colonne. */
export const runLength = (column: Card[]): number => {
  let length = Math.min(1, column.length);
  while (length < column.length && follows(column[column.length - length], column[column.length - length - 1])) length++;
  return length;
};

/** Cartes déplaçables d'un coup, en s'aidant des cellules et des colonnes vides. */
const capacity = (game: FreeCellGame, to: Spot): number => {
  const free = game.cells.filter((cell) => cell === null).length;
  const empty = game.columns.filter((column, index) => column.length === 0 && index !== to.index).length;
  return (free + 1) * 2 ** empty;
};

const topOf = (game: FreeCellGame, spot: Spot): Card | null => {
  if (spot.kind === 'cell') return game.cells[spot.index];
  if (spot.kind === 'column') return game.columns[spot.index].at(-1) ?? null;
  return null;
};

/** Nombre de cartes qu'un déplacement emporterait ; 0 s'il est interdit. */
export const movable = (game: FreeCellGame, from: Spot, to: Spot): number => {
  const card = topOf(game, from);
  if (card === null || (from.kind === to.kind && from.index === to.index)) return 0;
  if (to.kind === 'cell') return game.cells[to.index] === null ? 1 : 0;
  if (to.kind === 'home') return game.homes[suitOf(card)] === rankOf(card) - 1 ? 1 : 0;

  const target = game.columns[to.index].at(-1);
  const run = from.kind === 'column' ? runLength(game.columns[from.index]) : 1;
  const limit = Math.min(run, capacity(game, to));
  if (target === undefined) return limit;
  // La carte à poser est imposée par celle qui l'attend.
  const count = rankOf(target) - rankOf(card);
  if (count < 1 || count > limit) return 0;
  const source = from.kind === 'column' ? game.columns[from.index] : [card];
  return follows(source[source.length - count], target) ? count : 0;
};

/** Cartes qu'il faudrait déplacer, et combien les places vides en permettent ; `null` si l'obstacle est ailleurs. */
export const shortage = (game: FreeCellGame, from: Spot, to: Spot): { needed: number; most: number } | null => {
  if (from.kind !== 'column' || to.kind !== 'column' || from.index === to.index) return null;
  const [source, target] = [game.columns[from.index], game.columns[to.index].at(-1)];
  if (source.length === 0 || target === undefined) return null;
  const needed = rankOf(target) - rankOf(source[source.length - 1]);
  const most = capacity(game, to);
  if (needed <= most || needed > runLength(source) || !follows(source[source.length - needed], target)) return null;
  return { needed, most };
};

export const move = (game: FreeCellGame, from: Spot, to: Spot, count = movable(game, from, to)): FreeCellGame | null => {
  if (count < 1 || count > movable(game, from, to)) return null;
  const next: FreeCellGame = {
    ...game,
    cells: [...game.cells],
    homes: [...game.homes],
    columns: game.columns.map((column) => [...column]),
  };
  const cards = from.kind === 'cell' ? [game.cells[from.index]!] : next.columns[from.index].splice(-count);
  if (from.kind === 'cell') next.cells[from.index] = null;
  if (to.kind === 'cell') next.cells[to.index] = cards[0];
  else if (to.kind === 'home') next.homes[suitOf(cards[0])]++;
  else next.columns[to.index].push(...cards);
  return next;
};

const spots = (game: FreeCellGame): Spot[] => [
  ...game.cells.map((_, index): Spot => ({ kind: 'cell', index })),
  ...game.columns.map((_, index): Spot => ({ kind: 'column', index })),
];

const HOME: Spot = { kind: 'home', index: 0 };

/** Range les cartes dont plus aucune autre n'aura besoin. */
export const sendHome = (game: FreeCellGame): FreeCellGame => {
  for (const from of spots(game)) {
    const card = topOf(game, from);
    if (card === null || !movable(game, from, HOME)) continue;
    const others = isRed(card) ? [0, 3] : [1, 2];
    if (rankOf(card) > 2 && others.some((suit) => game.homes[suit] < rankOf(card) - 1)) continue;
    return sendHome(move(game, from, HOME)!);
  }
  return game;
};

export const isStuck = (game: FreeCellGame): boolean =>
  !isWon(game) && !spots(game).some((from) => [HOME, ...spots(game)].some((to) => movable(game, from, to) > 0));
