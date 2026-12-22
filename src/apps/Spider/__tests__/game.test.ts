import { describe, expect, it } from 'vitest';
import { canDeal, canMove, deal, dealRow, hints, isWon, move, runLength, SpiderCard, SpiderGame } from '../game';

let nextId = 0;
/** Cartes face visible ; `suit` 3 = pique, 2 = cœur. */
const cards = (suit: number, ...ranks: number[]): SpiderCard[] => ranks.map((rank) => ({ id: nextId++, face: suit * 13 + rank - 1, isUp: true }));
const table = (columns: SpiderCard[][]): SpiderGame => ({
  suits: 2,
  stock: [],
  columns: Array.from({ length: 10 }, (_, index) => columns[index] ?? []),
  completed: [],
  score: 500,
  moves: 0,
});

describe('Spider Solitaire', () => {
  it('distribue 54 cartes et en garde 50 pour cinq donnes', () => {
    const game = deal(1);
    expect(game.columns.map((column) => column.length)).toEqual([6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
    expect(game.columns.every((column) => column.filter((card) => card.isUp).length === 1)).toBe(true);
    expect(game.stock).toHaveLength(50);
    expect(new Set([...game.stock, ...game.columns.flat()].map((card) => Math.floor(card.face / 13)))).toEqual(new Set([3]));
  });

  it('ne déplace en bloc que des cartes de même couleur', () => {
    const game = table([[...cards(3, 9), ...cards(2, 8), ...cards(3, 7)], cards(3, 8), [...cards(3, 6, 5)], cards(2, 7)]);
    expect(runLength(game.columns[0])).toBe(1);
    expect(canMove(game, 0, 1, 1)).toBe(true);
    expect(canMove(game, 0, 2, 1)).toBe(false);
    expect(canMove(game, 2, 2, 3)).toBe(true);
  });

  it('retire une suite complète et retourne la carte découverte', () => {
    const hidden = { ...cards(2, 4)[0], isUp: false };
    const game = table([[hidden, ...cards(3, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2)], cards(3, 1)]);
    const next = move(game, 1, 1, 0)!;
    expect(next.completed).toEqual([3]);
    expect(next.columns[0]).toEqual([{ ...hidden, isUp: true }]);
    expect(next.score).toBe(599);
  });

  it('refuse la donne tant qu’une colonne est vide', () => {
    const game = deal(4);
    expect(dealRow(game)!.stock).toHaveLength(40);
    expect(canDeal({ ...game, columns: [[], ...game.columns.slice(1)] })).toBe(false);
  });

  it('conseille d’abord la même couleur', () => {
    const game = table([[...cards(2, 13), ...cards(3, 4)], cards(2, 5), cards(3, 5)]);
    expect(hints(game)[0]).toEqual({ from: 0, count: 1, to: 2 });
    expect(isWon({ ...game, completed: [3, 3, 3, 3, 2, 2, 2, 2] })).toBe(true);
  });
});
