/** Règles du Spider Solitaire, sans affichage. */
import { Card, rankOf, suitOf } from '@/apps/Solitaire/game';

export type SuitCount = 1 | 2 | 4;

export interface SpiderCard {
  /** De 0 à 103 : deux jeux, donc deux fois chaque carte. */
  id: number;
  face: Card;
  isUp: boolean;
}

export interface SpiderGame {
  suits: SuitCount;
  /** Cinq donnes de dix cartes. */
  stock: SpiderCard[];
  columns: SpiderCard[][];
  /** Couleurs des suites complètes déjà retirées. */
  completed: number[];
  score: number;
  moves: number;
}

const SUITS_USED: Record<SuitCount, number[]> = { 1: [3], 2: [3, 2], 4: [3, 2, 0, 1] };
const START_SCORE = 500;
const RUN_BONUS = 100;

export const deal = (suits: SuitCount, random: () => number = Math.random): SpiderGame => {
  const deck = Array.from({ length: 104 }, (_, id): SpiderCard => {
    const used = SUITS_USED[suits];
    return { id, face: used[Math.floor(id / 13) % used.length] * 13 + (id % 13), isUp: false };
  });
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  const columns: SpiderCard[][] = Array.from({ length: 10 }, () => []);
  deck.splice(0, 54).forEach((card, index) => columns[index % 10].push(card));
  return { suits, stock: deck, columns: columns.map(turnUpLast), completed: [], score: START_SCORE, moves: 0 };
};

const turnUpLast = (column: SpiderCard[]): SpiderCard[] =>
  column.map((card, index) => (index === column.length - 1 && !card.isUp ? { ...card, isUp: true } : card));

/** Suite de même couleur au bas d'une colonne : ce qui se déplace d'un bloc. */
export const runLength = (column: SpiderCard[]): number => {
  let length = Math.min(1, column.length);
  while (length < column.length) {
    const [upper, lower] = [column[column.length - length - 1], column[column.length - length]];
    if (!upper.isUp || suitOf(upper.face) !== suitOf(lower.face) || rankOf(upper.face) !== rankOf(lower.face) + 1) break;
    length++;
  }
  return length;
};

/** Retire les suites du roi à l'as, et retourne les cartes découvertes. */
const settle = (game: SpiderGame): SpiderGame => {
  let { completed, score } = game;
  const columns = game.columns.map((column) => {
    if (runLength(column) < 13) return turnUpLast(column);
    completed = [...completed, suitOf(column[column.length - 1].face)];
    score += RUN_BONUS;
    return turnUpLast(column.slice(0, -13));
  });
  return { ...game, columns, completed, score };
};

export const canMove = (game: SpiderGame, from: number, count: number, to: number): boolean => {
  const source = game.columns[from];
  if (from === to || count < 1 || count > runLength(source)) return false;
  const target = game.columns[to].at(-1);
  return !target || rankOf(target.face) === rankOf(source[source.length - count].face) + 1;
};

export const move = (game: SpiderGame, from: number, count: number, to: number): SpiderGame | null => {
  if (!canMove(game, from, count, to)) return null;
  const held = game.columns[from].slice(-count);
  const columns = game.columns.map((column, index) => {
    if (index === from) return column.slice(0, -count);
    return index === to ? [...column, ...held] : column;
  });
  return settle({ ...game, columns, score: Math.max(0, game.score - 1), moves: game.moves + 1 });
};

/** Une colonne vide interdit la donne. */
export const canDeal = (game: SpiderGame): boolean => game.stock.length > 0 && game.columns.every((column) => column.length > 0);

export const dealRow = (game: SpiderGame): SpiderGame | null => {
  if (!canDeal(game)) return null;
  const columns = game.columns.map((column, index) => [...column, { ...game.stock[index], isUp: true }]);
  return settle({ ...game, stock: game.stock.slice(10), columns });
};

export const isWon = (game: SpiderGame): boolean => game.completed.length === 8;

export interface Hint {
  from: number;
  count: number;
  to: number;
}

/** Déplacements utiles, les meilleurs d'abord : sur la même couleur, puis ailleurs, puis vers une colonne vide. */
export const hints = (game: SpiderGame): Hint[] => {
  const found: (Hint & { value: number })[] = [];
  game.columns.forEach((source, from) => {
    const count = runLength(source);
    if (count === 0) return;
    const head = source[source.length - count];
    const above = source[source.length - count - 1];
    game.columns.forEach((column, to) => {
      if (!canMove(game, from, count, to)) return;
      const target = column.at(-1);
      // Déplacer une colonne entière vers une vide, ou d'un rang égal à un autre, n'avance à rien.
      if (!target && !above) return;
      const isSameSuit = target !== undefined && suitOf(target.face) === suitOf(head.face);
      if (target && !isSameSuit && above?.isUp && rankOf(above.face) === rankOf(target.face)) return;
      found.push({ from, count, to, value: isSameSuit ? 2 : target ? 1 : 0 });
    });
  });
  return found.sort((a, b) => b.value - a.value || b.count - a.count).map(({ from, count, to }) => ({ from, count, to }));
};
