/** Règles et adversaire de Reversi. Plateau de 64 cases ; 1 pour les noirs, -1 pour les blancs, 0 pour une case vide. */
export type Side = 1 | -1;
export type Board = (Side | 0)[];

const DIRECTIONS = [-9, -8, -7, -1, 1, 7, 8, 9];

export const startBoard = (): Board => {
  const board: Board = Array(64).fill(0);
  board[27] = board[36] = -1;
  board[28] = board[35] = 1;
  return board;
};

/** Pions retournés en jouant `square` ; aucun si le coup est interdit. */
export const flips = (board: Board, square: number, side: Side): number[] => {
  if (board[square] !== 0) return [];
  return DIRECTIONS.flatMap((step) => {
    const line: number[] = [];
    let at = square;
    for (;;) {
      const column = at % 8;
      at += step;
      // Une ligne ne passe pas d'un bord à l'autre.
      if (at < 0 || at > 63 || Math.abs((at % 8) - column) > 1) return [];
      if (board[at] === 0) return [];
      if (board[at] === side) return line;
      line.push(at);
    }
  });
};

export const play = (board: Board, square: number, side: Side): Board => {
  const turned = new Set([square, ...flips(board, square, side)]);
  return board.map((piece, index) => (turned.has(index) ? side : piece));
};

export const legalSquares = (board: Board, side: Side): number[] => board.flatMap((_, square) => (flips(board, square, side).length > 0 ? [square] : []));

export const count = (board: Board, side: Side): number => board.filter((piece) => piece === side).length;

/** Valeur des cases d'un quart de plateau : les coins sont imprenables, leurs voisines dangereuses. */
const WEIGHTS = [100, -25, 12, 6, -25, -45, -4, -3, 12, -4, 4, 2, 6, -3, 2, 1];
const weightAt = (square: number): number => {
  const [x, y] = [square % 8, Math.floor(square / 8)];
  return WEIGHTS[Math.min(y, 7 - y) * 4 + Math.min(x, 7 - x)];
};

const evaluate = (board: Board, side: Side): number => {
  if (!board.includes(0)) return (count(board, side) - count(board, -side as Side)) * 1000;
  const position = board.reduce<number>((sum, piece, square) => sum + piece * weightAt(square), 0) * side;
  return position + 6 * (legalSquares(board, side).length - legalSquares(board, -side as Side).length);
};

const search = (board: Board, side: Side, depth: number, alpha: number, beta: number, hasPassed: boolean): number => {
  if (depth === 0) return evaluate(board, side);
  const moves = legalSquares(board, side);
  const other = -side as Side;
  if (moves.length === 0) {
    if (hasPassed) return (count(board, side) - count(board, other)) * 1000;
    return -search(board, other, depth, -beta, -alpha, true);
  }
  for (const move of moves) {
    alpha = Math.max(alpha, -search(play(board, move, side), other, depth - 1, -beta, -alpha, false));
    if (alpha >= beta) break;
  }
  return alpha;
};

/** Meilleur coup de l'ordinateur ; `depth` fixe son niveau. */
export const bestMove = (board: Board, side: Side, depth: number, random: () => number = Math.random): number | null => {
  const scored = legalSquares(board, side).map((move) => ({
    move,
    value: -search(play(board, move, side), -side as Side, depth - 1, -Infinity, Infinity, false) + random() * 3,
  }));
  return scored.sort((a, b) => b.value - a.value)[0]?.move ?? null;
};
