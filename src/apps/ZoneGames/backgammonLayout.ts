/**
 * Placement du Backgammon, repris des ressources `RECTS` (14120) et `CONFIG` de `bckgres.dll`.
 * Les flèches sont numérotées du côté de l'utilisateur : la 1 en bas à droite, la 24 au-dessus.
 */
import { BAR, Board, Boards, OFF, Player } from './backgammon';
import type { ButtonFaces, Rect } from './placement';

export const SIZE = [640, 379] as const;
const CHECKER = { width: 27, height: 29 } as const;
const EDGE_HEIGHT = 6;

const BOTTOM = [455, 420, 385, 350, 315, 280, 203, 168, 132, 97, 62, 28];
const TOP = [28, 63, 99, 133, 169, 203, 283, 318, 353, 387, 424, 458];

/** Flèche où se posent les pions. */
const pointRect = (point: number): Rect =>
  point <= 12 ? [BOTTOM[point - 1], 217, BOTTOM[point - 1] + 30, 363] : [TOP[point - 13], 16, TOP[point - 13] + 29, 162];

const BAR_RECTS: Rect[] = [[242, 16, 271, 162], [242, 217, 271, 363]];
const TRAY_RECTS: Rect[] = [[510, 270, 539, 361], [510, 16, 539, 107]];

/** Zones où l'on clique : les flèches, un peu plus hautes que leurs pions, la barre et la sortie. */
export const zoneRect = (place: number): Rect => {
  if (place === BAR) return [244, 12, 269, 362];
  if (place === OFF) return [510, 247, 560, 360];
  const [left, top, right, bottom] = pointRect(place);
  return place <= 12 ? [left, 192, right, bottom] : [left, top, right, 187];
};

export const ZONES = Array.from({ length: 26 }, (_, place) => place);

/** Parcours au clavier : deux rangées, la barre au milieu et la sortie au bout. */
export const KEY_ROWS = [
  [13, 14, 15, 16, 17, 18, BAR, 19, 20, 21, 22, 23, 24, OFF],
  [12, 11, 10, 9, 8, 7, BAR, 6, 5, 4, 3, 2, 1, OFF],
] as const;

/** Losange de la flèche, dans le cadre du plateau. */
const BOTTOM_MARKS = [461, 426, 391, 357, 321, 288, 211, 174, 141, 106, 69, 33];
const TOP_MARKS = [33, 69, 105, 139, 175, 210, 290, 325, 360, 394, 430, 465];
export const markAt = (place: number): readonly [number, number] => {
  if (place === BAR) return [259, 185];
  if (place === OFF) return [514, 368];
  return place <= 12 ? [BOTTOM_MARKS[place - 1], 367] : [TOP_MARKS[place - 13], 4];
};
export const MARK_TARGET: Rect = [0, 0, 13, 8];
export const MARK_ORIGIN: Rect = [14, 0, 27, 8];
/** Sur la barre, sans le bois du cadre autour. */
export const MARK_BAR: Rect = [28, 0, 35, 8];

/** Chiffres du cadre : 12 à 7, puis 6 à 1, en haut comme en bas. */
export const NUMBERS: { from: Rect; at: readonly [number, number] }[] = [
  { from: [0, 0, 187, 9], at: [33, 3] },
  { from: [188, 0, 367, 9], at: [293, 3] },
  { from: [0, 0, 187, 9], at: [33, 367] },
  { from: [188, 0, 367, 9], at: [290, 367] },
];

export const TURN_AT = [[563, 368], [563, 4]] as const;
export const TURN_SPRITES: Rect[] = [[0, 0, 7, 8], [0, 8, 7, 16]];

/** Dés de chaque joueur : les siens à droite, ceux de l'adversaire à gauche ; un seul au jet de départ. */
export const DICE_AT = [[[366, 167], [411, 167]], [[56, 167], [101, 167]]] as const;
export const OPENING_AT = [[388, 167], [78, 167]] as const;

/** Dé d'une planche : `row` choisit marron ou blanc, la face 0 est vierge. */
export const largeDie = (row: number, face: number): Rect => [face * 44, row * 44, face * 44 + 43, row * 44 + 43];
const SMALL_AT = [0, 25, 50, 74, 99, 124, 148];
export const smallDie = (row: number, face: number): Rect => [SMALL_AT[face], row * 24 + row, SMALL_AT[face] + 24, row * 24 + 24];
export const miniDie = (row: number, face: number): Rect => [face * 18, row * 18, face * 18 + 17, row * 18 + 17];

export const CUBE_AT = [[600, 281], [600, 75]] as const;
export const cubeSprite = (value: number): Rect => {
  const index = Math.log2(value) - 1;
  return [index * 22, 0, index * 22 + 21, 21];
};

export const DOUBLE_AT = [522, 168] as const;
export const RESIGN_AT = [522, 200] as const;
export const ROLL_AT = [376, 178] as const;
export const FRAME_FACES: ButtonFaces = [[0, 0, 91, 23], [93, 0, 184, 23], [187, 0, 278, 23], [280, 0, 371, 23]];
export const ROLL_FACES: ButtonFaces = [[0, 0, 68, 21], [69, 0, 137, 21], [69, 0, 137, 21], [138, 0, 206, 21]];

export const STATUS_AT = [155, 163] as const;
export const GAME_AT = [272, 163] as const;
export const MATCH_AT = [100, 100] as const;

/** Colonne de droite : l'utilisateur en bas, l'adversaire en haut. */
export const TEXTS: { name: Rect; pips: Rect; score: Rect }[] = [
  { name: [545, 310, 622, 328], pips: [545, 330, 622, 345], score: [545, 345, 622, 360] },
  { name: [545, 18, 622, 36], pips: [545, 38, 622, 53], score: [545, 53, 622, 68] },
];
export const MATCH_TEXT: Rect = [522, 136, 614, 158];

/** Pion affiché : il garde son identité d'une place à l'autre, pour glisser. */
export interface Checker {
  id: string;
  player: Player;
  /** Place vue par son joueur. */
  at: number;
}

export const placeCheckers = (boards: Boards): Checker[] =>
  ([0, 1] as const).flatMap((player) =>
    boards[player].flatMap((count, at) => Array.from({ length: count }, () => at)).map((at, index): Checker => ({ id: `${player}-${index}`, player, at }))
  );

/** Suit une nouvelle position : seuls les pions qui ont quitté leur place bougent, et passent au-dessus. */
export const followCheckers = (checkers: Checker[], boards: Boards): Checker[] => {
  const spare: Record<Player, number[]> = { 0: [], 1: [] };
  const missing = ([0, 1] as const).map((player) => {
    const counts: Board = [...boards[player]];
    for (const { at } of checkers.filter((checker) => checker.player === player)) counts[at]--;
    counts.forEach((count, at) => {
      for (let left = count; left > 0; left--) spare[player].push(at);
    });
    return counts;
  });
  const kept: Checker[] = [];
  const moved: Checker[] = [];
  for (const checker of [...checkers].reverse()) {
    if (missing[checker.player][checker.at] < 0) {
      missing[checker.player][checker.at]++;
      moved.push({ ...checker, at: spare[checker.player].shift()! });
    } else kept.unshift(checker);
  }
  return moved.length === 0 ? checkers : [...kept, ...moved];
};

/** Coin d'un pion, `order` compté depuis le bord ; une flèche pleine les resserre. */
export const checkerAt = (player: Player, at: number, order: number, count: number): readonly [number, number] => {
  if (at === OFF) return player === 0 ? [TRAY_RECTS[0][0], 354 - order * EDGE_HEIGHT] : [TRAY_RECTS[1][0], 16 + order * EDGE_HEIGHT];
  const [left, top, , bottom] = at === BAR ? BAR_RECTS[player] : pointRect(player === 0 ? at : 25 - at);
  const step = Math.min(CHECKER.height, Math.floor((bottom - top - CHECKER.height) / Math.max(1, count - 1)));
  return [left + 1, bottom > 200 ? bottom - CHECKER.height - order * step : top + order * step];
};
