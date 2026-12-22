import { describe, expect, it } from 'vitest';
import { cardsLeft, dealNumber, FreeCellGame, isStuck, isWon, movable, move, runLength, sendHome, shortage } from '../game';

const SUITS = 'TCHP';
/** « 7H » : sept de cœur (T trèfle, C carreau, H cœur, P pique). */
const card = (name: string) => SUITS.indexOf(name.slice(-1)) * 13 + Number(name.slice(0, -1)) - 1;
const table = (columns: string[][], partial: Partial<FreeCellGame> = {}): FreeCellGame => ({
  number: 1,
  cells: [null, null, null, null],
  homes: [0, 0, 0, 0],
  columns: Array.from({ length: 8 }, (_, index) => (columns[index] ?? []).map(card)),
  ...partial,
});
const column = (index: number) => ({ kind: 'column' as const, index });

describe('FreeCell', () => {
  it('distribue la partie n° 1 comme celle de Windows', () => {
    const game = dealNumber(1);
    expect(game.columns.map((cards) => cards[0])).toEqual(['11C', '2C', '9H', '11T', '5C', '7H', '7T', '5H'].map(card));
    expect(game.columns.map((cards) => cards.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6]);
    expect(new Set(game.columns.flat()).size).toBe(52);
  });

  it('déplace une suite entière si les places vides le permettent', () => {
    const full = table([['9P', '8H', '7T'], ['10H'], ['2P'], ['3P'], ['4P'], ['5P'], ['6P'], ['11P']]);
    expect(runLength(full.columns[0])).toBe(3);
    expect(movable(full, column(0), column(1))).toBe(3);
    const noCells = { ...full, cells: ['1T', '1C', '1H', '1P'].map(card) };
    expect(movable(noCells, column(0), column(1))).toBe(0);
    expect(shortage(noCells, column(0), column(1))).toEqual({ needed: 3, most: 1 });
    expect(shortage(full, column(0), column(2))).toBeNull();
    const moved = move(full, column(0), column(1))!;
    expect(moved.columns[1]).toHaveLength(4);
    expect(moved.columns[0]).toHaveLength(0);
  });

  it('refuse deux cartes de même couleur', () => {
    expect(movable(table([['7T'], ['8P']]), column(0), column(1))).toBe(0);
    expect(movable(table([['7C'], ['8P']]), column(0), column(1))).toBe(1);
  });

  it('range seulement les cartes devenues inutiles', () => {
    const done = sendHome(table([['3T', '2T', '1T']]));
    // Le 3 noir peut encore recevoir un 2 rouge.
    expect(done.homes).toEqual([2, 0, 0, 0]);
    expect(cardsLeft(done)).toBe(50);
  });

  it('reconnaît une partie gagnée ou bloquée', () => {
    expect(isWon(table([], { homes: [13, 13, 13, 13] }))).toBe(true);
    const cells = ['13T', '13P', '12T', '12P'].map(card);
    expect(isStuck(table([['5T'], ['7T'], ['9T'], ['11T'], ['5P'], ['7P'], ['9P'], ['11P']], { cells }))).toBe(true);
  });
});
