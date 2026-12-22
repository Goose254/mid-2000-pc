import { describe, expect, it } from 'vitest';
import * as checkers from '../checkers';
import * as reversi from '../reversi';

describe('Reversi', () => {
  it('ouvre sur quatre coups, qui retournent un pion', () => {
    const board = reversi.startBoard();
    expect(reversi.legalSquares(board, 1)).toEqual([19, 26, 37, 44]);
    expect(reversi.flips(board, 19, 1)).toEqual([27]);
    expect(reversi.count(reversi.play(board, 19, 1), 1)).toBe(4);
  });

  it('ne retourne rien par-dessus le bord', () => {
    const board = reversi.startBoard().map(() => 0) as reversi.Board;
    board[7] = -1;
    board[8] = 1;
    expect(reversi.flips(board, 6, 1)).toEqual([]);
  });

  it("l'ordinateur prend un coin offert et finit ses parties", () => {
    const board = Array(64).fill(0) as reversi.Board;
    board[1] = 1;
    board[2] = -1;
    board[35] = 1;
    board[36] = -1;
    expect(reversi.bestMove(board, -1, 2, () => 0)).toBe(0);

    let state = reversi.startBoard();
    let side: reversi.Side = 1;
    for (let passes = 0; passes < 2; side = -side as reversi.Side) {
      const move = reversi.bestMove(state, side, 1);
      passes = move === null ? passes + 1 : 0;
      if (move !== null) state = reversi.play(state, move, side);
    }
    expect(reversi.legalSquares(state, 1)).toEqual([]);
  });
});

describe('Dames', () => {
  const empty = (): checkers.Board => Array(64).fill(0);

  it('place douze pions de chaque côté, les rouges commencent avec sept coups', () => {
    const board = checkers.startBoard();
    expect([checkers.count(board, 1), checkers.count(board, -1)]).toEqual([12, 12]);
    expect(checkers.legalMoves(board, 1)).toHaveLength(7);
  });

  it('oblige à prendre, et à continuer la prise', () => {
    const board = empty();
    board[56] = 1;
    board[49] = board[35] = -1;
    board[62] = 1;
    expect(checkers.legalMoves(board, 1)).toEqual([{ from: 56, to: 42, captured: 49 }]);
    const first = checkers.play(board, { from: 56, to: 42, captured: 49 });
    expect(first.chain).toBe(42);
    expect(checkers.play(first.board, checkers.legalMoves(first.board, 1, 42)[0]).chain).toBeUndefined();
  });

  it('couronne une dame, qui sait reculer', () => {
    const board = empty();
    board[10] = 1;
    const { board: crowned } = checkers.play(board, { from: 10, to: 1 });
    expect(crowned[1]).toBe(2);
    expect(checkers.legalMoves(crowned, 1)).toHaveLength(2);
  });

  it("l'ordinateur prend un pion laissé sans défense", () => {
    const board = empty();
    board[17] = -1;
    board[26] = 1;
    board[62] = 1;
    expect(checkers.bestMove(board, -1, 3)?.captured).toBe(26);
  });
});
