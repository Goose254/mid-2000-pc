/** Placement d'Atout Pique, repris des ressources `CONFIG` de `shvlres.dll`. Les places tournent : bas, gauche, haut, droite. */
import type { ButtonFaces, Rect } from './placement';

export const SIZE = [618, 362] as const;
export const HAND: Rect = [186, 262, 432, 344];
export const CARD_WIDTH = 54;
export const CARD_HEIGHT = 72;
export const CARD_OFFSET = 16;
export const CARD_POPUP = 10;

export const TRICK_AT = [[282, 145], [221, 107], [282, 67], [343, 107]] as const;
export const NAMES: Rect[] = [[222, 222, 397, 241], [62, 122, 191, 141], [222, 22, 397, 41], [427, 122, 556, 141]];
export const BIDS_AT = [[282, 241], [99, 141], [282, 41], [464, 141]] as const;
/** Cadres de 54 × 72 où la grande annonce est centrée. */
export const LARGE_BIDS_AT = [[282, 155], [191, 107], [282, 37], [373, 107]] as const;

/** Équipe jaune, équipe bleue. */
export const BID_PLATES: Rect[] = [[0, 83, 54, 101], [54, 83, 108, 101]];
export const SCORE_PLATES: Rect[] = [[0, 101, 72, 125], [72, 101, 144, 125]];
export const SCORE_PLATES_AT = [[51, 40], [131, 40]] as const;
export const BAGS_AT = [[56, 41], [136, 41]] as const;
export const SCORES: Rect[] = [[78, 41, 122, 63], [158, 41, 202, 63]];
export const bagSprite = (bags: number): Rect => [1 + bags * 17, 1, 17 + bags * 17, 23];

/** Rang d'une annonce dans la planche : de 1 à 13, zéro, double zéro, puis « ? ». */
export const largeBidSprite = (bid: number | null): Rect => {
  const index = bid === null ? 15 : bid > 0 ? bid - 1 : 13 - bid;
  return [index * 40, 24, index * 40 + 40, 54];
};

/** Quatre états alignés dans la planche, d'un même pas. */
const faces = (left: number, top: number, width: number, height: number, gap = 1): ButtonFaces => {
  const at = (index: number): Rect => [left + index * (width + gap), top, left + index * (width + gap) + width, top + height];
  return [at(0), at(1), at(2), at(3)];
};

export const TABLE_BUTTON = faces(1, 55, 122, 27);
export const BUTTONS_AT = { score: [51, 260], auto: [51, 295], play: [446, 260], last: [446, 295] } as const;

export const BIDDING: Rect = [70, 176, 549, 257];
/** Plus large que dans la ressource (50 à 430) : le texte français y tient sur deux lignes. */
export const BIDDING_TEXT: Rect = [20, 6, 460, 38];
export const BLIND_FACES = [faces(1, 83, 190, 28), faces(1, 112, 190, 28)] as const;
export const BLIND_AT = [[50, 45], [241, 45]] as const;
export const bidFaces = (bid: number): ButtonFaces => (bid === 0 ? faces(1, 141, 34, 28) : bid === 13 ? faces(261, 141, 34, 28) : faces(141, 141, 29, 28));
export const bidAt = (bid: number): readonly [number, number] => [bid === 0 ? 18 : 23 + bid * 31, 45];

export const HAND_PANEL = { size: [425, 235], title: [8, 19, 417, 37], close: [407, 4, 421, 17], teams: [[210, 57, 272, 73], [304, 57, 366, 73]] } as const;
/** Lignes du compte : leur hauteur, et les colonnes du titre et des deux équipes. */
export const HAND_ROWS = { tricks: 76, bags: 93, contract: 112, bonus: 129, nil: 146, penalty: 163, total: 182 } as const;
export const HAND_COLUMNS = [215, 309] as const;

export const GAME_PANEL = {
  size: [324, 251],
  title: [64, 8, 260, 30],
  close: [306, 4, 320, 17],
  /** Vainqueurs, puis perdants : équipe, joueurs et score. */
  teams: [
    { name: [98, 67, 200, 81], players: [[98, 91, 200, 105], [98, 107, 200, 121]], score: [253, 67, 284, 81] },
    { name: [98, 157, 200, 171], players: [[98, 181, 200, 195], [98, 197, 200, 211]], score: [253, 157, 284, 171] },
  ],
} as const;

/** Case d'une carte dans la planche : pique, cœur, carreau, trèfle, du deux à l'as. */
export const cardSprite = (card: number): Rect => {
  const row = 3 - Math.floor(card / 13);
  // Notre ordre est trèfle, carreau, cœur, pique ; celui du CD, l'inverse exact.
  const column = (card % 13 + 12) % 13;
  return [column * CARD_WIDTH, row * CARD_HEIGHT, (column + 1) * CARD_WIDTH, (row + 1) * CARD_HEIGHT];
};
