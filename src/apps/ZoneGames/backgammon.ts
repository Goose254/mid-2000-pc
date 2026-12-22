/**
 * Règles du Backgammon, sans affichage. Chaque joueur voit le plateau de son côté : ses pions vont
 * de sa flèche 24 à sa flèche 1, puis sortent (0). 25 est la barre. La flèche `n` de l'un est la `25 - n` de l'autre.
 */
export type Player = 0 | 1;
/** Pions d'un joueur par place : sortis (0), flèches 1 à 24, barre (25). */
export type Board = number[];
export type Boards = readonly [Board, Board];

export const BAR = 25;
export const OFF = 0;
export const CHECKERS = 15;

export interface Step {
  from: number;
  to: number;
  die: number;
}

export interface Turn {
  steps: Step[];
  boards: Boards;
}

export const other = (player: Player): Player => (player === 0 ? 1 : 0);

export const startBoard = (): Board => {
  const board = Array<number>(26).fill(0);
  board[24] = 2;
  board[13] = 5;
  board[8] = 3;
  board[6] = 5;
  return board;
};

export const pipCount = (board: Board): number => board.reduce((sum, count, place) => sum + count * place, 0);

/** Pion le plus en arrière. */
export const farthest = (board: Board): number => {
  for (let place = BAR; place > 0; place--) if (board[place] > 0) return place;
  return 0;
};

/** Où ce dé mène le pion, ou `null` s'il ne peut pas y aller. */
const landing = (boards: Boards, player: Player, from: number, die: number): number | null => {
  const own = boards[player];
  if (own[from] === 0 || from === OFF || (own[BAR] > 0 && from !== BAR)) return null;
  const to = from - die;
  if (to > 0) return boards[other(player)][25 - to] > 1 ? null : to;
  // Sortir : tout le monde est dans le jan intérieur, avec le dé exact ou depuis la flèche la plus haute.
  const back = farthest(own);
  return back <= 6 && (to === 0 || from === back) ? OFF : null;
};

export const isHit = (boards: Boards, player: Player, step: Step): boolean => step.to !== OFF && boards[other(player)][25 - step.to] === 1;

export const applyStep = (boards: Boards, player: Player, step: Step): Boards => {
  const next: [Board, Board] = [[...boards[0]], [...boards[1]]];
  next[player][step.from]--;
  next[player][step.to]++;
  if (isHit(boards, player, step)) {
    next[other(player)][25 - step.to]--;
    next[other(player)][BAR]++;
  }
  return next;
};

/** Dés d'un lancer : un double se joue quatre fois. */
export const diceOf = (roll: readonly [number, number]): number[] => (roll[0] === roll[1] ? Array<number>(4).fill(roll[0]) : [...roll]);

export const without = (dice: number[], die: number): number[] => {
  const index = dice.indexOf(die);
  return dice.filter((_, other) => other !== index);
};

const stepsWith = (boards: Boards, player: Player, die: number): Step[] => {
  const steps: Step[] = [];
  for (let from = BAR; from > 0; from--) {
    const to = landing(boards, player, from, die);
    if (to !== null) steps.push({ from, to, die });
  }
  return steps;
};

/** Nombre de dés que l'on peut jouer au plus. */
const mostPlayable = (boards: Boards, player: Player, dice: number[], memo = new Map<string, number>()): number => {
  if (dice.length === 0) return 0;
  // Les flèches fermées de l'adversaire ne bougent pas : nos pions suffisent à reconnaître une position.
  const key = `${boards[player].join()}|${dice.join()}`;
  const known = memo.get(key);
  if (known !== undefined) return known;
  let most = 0;
  for (const die of new Set(dice)) {
    for (const step of stepsWith(boards, player, die)) {
      most = Math.max(most, 1 + mostPlayable(applyStep(boards, player, step), player, without(dice, die), memo));
      if (most === dice.length) break;
    }
  }
  memo.set(key, most);
  return most;
};

/** Pas permis avec les dés restants : on doit en jouer le plus possible, et à défaut des deux, le plus fort. */
export const legalSteps = (boards: Boards, player: Player, dice: number[]): Step[] => {
  const memo = new Map<string, number>();
  const most = mostPlayable(boards, player, dice, memo);
  if (most === 0) return [];
  const steps = [...new Set(dice)].flatMap((die) =>
    stepsWith(boards, player, die).filter((step) => 1 + mostPlayable(applyStep(boards, player, step), player, without(dice, die), memo) === most)
  );
  if (most > 1 || dice.length < 2) return steps;
  const highest = Math.max(...steps.map(({ die }) => die));
  return steps.filter(({ die }) => die === highest);
};

/** Toutes les façons de jouer un lancer, une par position obtenue. */
export const legalTurns = (boards: Boards, player: Player, dice: number[]): Turn[] => {
  const seen = new Set<string>();
  const ends: Turn[] = [];
  const visit = (current: Boards, left: number[], steps: Step[]) => {
    const key = `${current[0].join()}|${current[1].join()}|${left.join()}`;
    if (seen.has(key)) return;
    seen.add(key);
    let isEnd = true;
    for (const die of new Set(left)) {
      for (const step of stepsWith(current, player, die)) {
        isEnd = false;
        visit(applyStep(current, player, step), without(left, die), [...steps, step]);
      }
    }
    if (isEnd) ends.push({ steps, boards: current });
  };
  visit(boards, dice, []);
  const most = Math.max(...ends.map(({ steps }) => steps.length));
  const turns = ends.filter(({ steps }) => steps.length === most);
  if (most !== 1 || dice.length < 2) return turns;
  const highest = Math.max(...turns.map(({ steps }) => steps[0].die));
  return turns.filter(({ steps }) => steps[0].die === highest);
};

/** Places qu'un même pion peut atteindre avec un ou plusieurs dés, et les pas qui y mènent. */
export const reachable = (boards: Boards, player: Player, dice: number[], from: number): Map<number, Step[]> => {
  const reached = new Map<number, Step[]>();
  const visit = (current: Boards, left: number[], place: number, steps: Step[]) => {
    for (const step of legalSteps(current, player, left)) {
      if (step.from !== place) continue;
      const path = [...steps, step];
      const known = reached.get(step.to);
      if (!known || known.length > path.length) reached.set(step.to, path);
      if (step.to !== OFF) visit(applyStep(current, player, step), without(left, step.die), step.to, path);
    }
  };
  visit(boards, dice, from, []);
  return reached;
};

/** Partie simple (1), gammon (2) ou backgammon (3), selon ce que le perdant n'a pas sorti. */
export const winKind = (loser: Board): 1 | 2 | 3 => {
  if (loser[OFF] > 0) return 1;
  return farthest(loser) >= 19 ? 3 : 2;
};
