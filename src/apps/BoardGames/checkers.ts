/**
 * Règles et adversaire des dames anglaises, celles de Windows XP : huit cases sur huit,
 * prise obligatoire, dames qui avancent et reculent d'une case.
 * 1 pour les rouges (en bas), -1 pour les blancs ; 2 et -2 pour leurs dames.
 */
export type Side = 1 | -1;
export type Piece = -2 | -1 | 0 | 1 | 2;
export type Board = Piece[];

export interface Move {
  from: number;
  to: number;
  /** Case du pion pris. */
  captured?: number;
}

const isDark = (square: number) => (square + Math.floor(square / 8)) % 2 === 1;

export const startBoard = (): Board =>
  Array.from({ length: 64 }, (_, square): Piece => {
    if (!isDark(square)) return 0;
    if (square < 24) return -1;
    return square >= 40 ? 1 : 0;
  });

const movesFrom = (board: Board, from: number): Move[] => {
  const piece = board[from];
  if (piece === 0) return [];
  const [x, y] = [from % 8, Math.floor(from / 8)];
  const rows = Math.abs(piece) === 2 ? [-1, 1] : [piece > 0 ? -1 : 1];
  return rows.flatMap((dy) =>
    [-1, 1].flatMap((dx): Move[] => {
      const inside = (distance: number) => x + dx * distance >= 0 && x + dx * distance < 8 && y + dy * distance >= 0 && y + dy * distance < 8;
      const at = (distance: number) => from + distance * (dy * 8 + dx);
      if (!inside(1)) return [];
      if (board[at(1)] === 0) return [{ from, to: at(1) }];
      if (Math.sign(board[at(1)]) !== Math.sign(piece) && inside(2) && board[at(2)] === 0) return [{ from, to: at(2), captured: at(1) }];
      return [];
    })
  );
};

/** Coups permis. `chain` : pion au milieu d'une prise multiple, seul à pouvoir jouer. */
export const legalMoves = (board: Board, side: Side, chain?: number): Move[] => {
  const all = board.flatMap((piece, square) => (Math.sign(piece) === side && (chain === undefined || chain === square) ? movesFrom(board, square) : []));
  const captures = all.filter((move) => move.captured !== undefined);
  return captures.length > 0 || chain !== undefined ? captures : all;
};

export interface Played {
  board: Board;
  /** Le même pion doit encore prendre. */
  chain?: number;
}

export const play = (board: Board, move: Move): Played => {
  const next = [...board];
  const piece = board[move.from];
  const row = Math.floor(move.to / 8);
  const isCrowned = Math.abs(piece) === 1 && row === (piece > 0 ? 0 : 7);
  next[move.from] = 0;
  if (move.captured !== undefined) next[move.captured] = 0;
  next[move.to] = isCrowned ? ((piece * 2) as Piece) : piece;
  const goesOn = move.captured !== undefined && !isCrowned && movesFrom(next, move.to).some(({ captured }) => captured !== undefined);
  return goesOn ? { board: next, chain: move.to } : { board: next };
};

export const count = (board: Board, side: Side): number => board.filter((piece) => Math.sign(piece) === side).length;

const evaluate = (board: Board, side: Side): number =>
  side *
  board.reduce<number>((sum, piece, square) => {
    if (piece === 0) return sum;
    const row = Math.floor(square / 8);
    const progress = Math.abs(piece) === 2 ? 0 : piece > 0 ? 7 - row : row;
    const center = 3.5 - Math.abs(3.5 - (square % 8));
    return sum + Math.sign(piece) * ((Math.abs(piece) === 2 ? 160 : 100) + progress * 2 + center);
  }, 0);

const search = (board: Board, side: Side, depth: number, alpha: number, beta: number, chain?: number): number => {
  const moves = legalMoves(board, side, chain);
  if (moves.length === 0) return -10_000 - depth;
  // Ne pas s'arrêter au milieu d'une prise.
  if (depth <= 0 && moves[0].captured === undefined) return evaluate(board, side);
  for (const move of moves) {
    const next = play(board, move);
    const value =
      next.chain === undefined
        ? -search(next.board, -side as Side, depth - 1, -beta, -alpha)
        : search(next.board, side, depth, alpha, beta, next.chain);
    alpha = Math.max(alpha, value);
    if (alpha >= beta) break;
  }
  return alpha;
};

export const bestMove = (board: Board, side: Side, depth: number, chain?: number, random: () => number = Math.random): Move | null => {
  const scored = legalMoves(board, side, chain).map((move) => {
    const next = play(board, move);
    const value =
      next.chain === undefined
        ? -search(next.board, -side as Side, depth - 1, -Infinity, Infinity)
        : search(next.board, side, depth, -Infinity, Infinity, next.chain);
    return { move, value: value + random() * 2 };
  });
  return scored.sort((a, b) => b.value - a.value)[0]?.move ?? null;
};
