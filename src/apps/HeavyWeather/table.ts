/**
 * Plan de la table de « Gros Temps », vue de dessus : x vers la droite, y vers le joueur, z au-dessus
 * du plateau. L'unité vaut environ un pixel au bas de l'image.
 */

export const TABLE_WIDTH = 440;
export const TABLE_HEIGHT = 850;
export const BALL_RADIUS = 10;
/** Axe des batteurs : la moitié gauche de la table se déduit de la droite par symétrie. */
const AXIS = 203;
/** Le couloir de lancement est à droite de ce mur. */
export const LANE_X = 400;
export const LANE_BALL = { x: 417, y: 772 };
export const DRAIN_Y = 826;

export type Side = 0 | 1;
/** Ce que la bille a touché, transmis aux règles avec un numéro. */
export type EventKind = 'bumper' | 'sling' | 'drum' | 'horn' | 'flag' | 'inlane' | 'outlane' | 'spin' | 'ramp' | 'cave' | 'maelstrom' | 'enter' | 'drain' | 'wall';

export interface Wall {
  ax: number;
  ay: number;
  /** Direction unitaire, normale (à gauche de la direction, vers le haut pour un mur tracé de gauche à droite) et longueur. */
  ux: number;
  uy: number;
  nx: number;
  ny: number;
  length: number;
  bounce: number;
  /** Ne retient la bille que du côté de sa normale. */
  oneWay: boolean;
  event?: 'sling' | 'drum' | 'horn';
  index: number;
}

type Point = readonly [number, number];
const mirror = ([x, y]: Point): Point => [2 * AXIS - x, y];

const wall = (a: Point, b: Point, options: Partial<Pick<Wall, 'bounce' | 'oneWay' | 'event' | 'index'>> = {}): Wall => {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / length;
  const uy = (b[1] - a[1]) / length;
  return { ax: a[0], ay: a[1], ux, uy, nx: uy, ny: -ux, length, bounce: 0.42, oneWay: false, index: 0, ...options };
};

const chain = (points: readonly Point[], options?: Parameters<typeof wall>[2]): Wall[] => points.slice(1).map((point, index) => wall(points[index], point, options));

const ARCH_RADIUS = (TABLE_WIDTH - 12) / 2;
/** Fronton arrondi, du haut du couloir de lancement jusqu'au bord gauche. */
export const ARCH: Point[] = Array.from({ length: 49 }, (_, step) => {
  const angle = (Math.PI * step) / 48;
  return [TABLE_WIDTH / 2 + ARCH_RADIUS * Math.cos(angle), 220 - ARCH_RADIUS * Math.sin(angle)] as const;
});

/** Socle d'une passerelle, percé en bas par son entrée. */
export const RIGHT_RAMP_BODY: Point[] = [[266, 446], [284, 374], [310, 352], [318, 380], [310, 446]];
export const LEFT_RAMP_BODY = RIGHT_RAMP_BODY.map(mirror);
export const RAMP_ENTRANCE_Y = 440;
export const RAMP_ENTRANCE_X = [118, 288] as const;
export const RAMP_HALF_WIDTH = 20;

/** Triangle élastique au-dessus du batteur gauche : le côté frappeur va du premier point au dernier. */
export const LEFT_SLING: Point[] = [[72, 596], [72, 666], [108, 690]];
export const RIGHT_SLING = LEFT_SLING.map(mirror);
/** Prolonge exactement le dessus du batteur au repos : la bille y roule sans accroc. */
export const LEFT_GUIDE: Point[] = [[38, 590], [38, 684], [124, 730]];
export const RIGHT_GUIDE = LEFT_GUIDE.map(mirror);

export const FLAG_DIVIDERS_X = [149, 185, 221, 257] as const;
export const FLAG_TOP = 112;
export const FLAG_BOTTOM = 150;
export const SPINNER_GUIDE: Point[] = [[56, 290], [56, 340]];
export const SPINNER_Y = 315;
/** Caisson des bidons, contre le mur gauche. */
export const DRUM_X = 30;
export const DRUMS_Y = [[424, 446], [449, 471], [474, 496]] as const;
export const DRUM_BOX: Point[][] = [[[6, 402], [DRUM_X, 422]], [[DRUM_X, 498], [6, 526]]];
export const CAVE_HOOD: Point[] = [[LANE_X, 416], [366, 430]];
export const GATE: Point[] = [[LANE_X, 212], [431, 184]];

/** Corne de brume : une cible posée sur le flanc intérieur de chaque passerelle. */
export const RIGHT_HORN: Point[] = [[267, 426], [277, 386]];
export const LEFT_HORN = RIGHT_HORN.map(mirror);

export const WALLS: Wall[] = [
  ...chain(ARCH, { bounce: 0.12 }),
  wall([434, 220], [434, 850]),
  wall([6, 220], [6, 850]),
  wall([LANE_X, 212], [LANE_X, 850]),
  wall([GATE[0][0], GATE[0][1]], [GATE[1][0], GATE[1][1]], { oneWay: true, bounce: 0.3 }),
  ...DRUM_BOX.flatMap((points) => chain(points)),
  wall([DRUM_X - 3, 422], [DRUM_X - 3, 498]),
  ...DRUMS_Y.map(([top, bottom], index) => wall([DRUM_X, top], [DRUM_X, bottom], { event: 'drum', index, bounce: 0.35 })),
  ...chain(CAVE_HOOD),
  ...chain(RIGHT_RAMP_BODY),
  ...chain(LEFT_RAMP_BODY),
  ...chain(LEFT_HORN, { event: 'horn', index: 0, bounce: 0.5 }),
  ...chain(RIGHT_HORN, { event: 'horn', index: 1, bounce: 0.5 }),
  ...chain(SPINNER_GUIDE),
  ...FLAG_DIVIDERS_X.map((x) => wall([x, FLAG_TOP], [x, FLAG_BOTTOM])),
  ...chain(LEFT_GUIDE, { bounce: 0.25 }),
  ...chain(RIGHT_GUIDE, { bounce: 0.25 }),
  ...chain(LEFT_SLING),
  ...chain(RIGHT_SLING),
  wall(LEFT_SLING[0], LEFT_SLING[2], { event: 'sling', index: 0 }),
  wall(RIGHT_SLING[0], RIGHT_SLING[2], { event: 'sling', index: 1 }),
];

export interface Disc {
  x: number;
  y: number;
  radius: number;
}

/** Bouées à cloche. */
export const BUMPERS: Disc[] = [
  { x: 150, y: 232, radius: 22 },
  { x: 256, y: 232, radius: 22 },
  { x: 203, y: 304, radius: 22 },
];
export const LIGHTHOUSE: Disc = { x: 335, y: 250, radius: 26 };

export interface Sensor extends Disc {
  event: 'flag' | 'inlane' | 'outlane';
  index: number;
}
export const SENSORS: Sensor[] = [
  ...[167, 203, 239].map((x, index) => ({ x, y: 134, radius: 14, event: 'flag' as const, index })),
  { x: 55, y: 650, radius: 14, event: 'inlane', index: 0 },
  { x: 351, y: 650, radius: 14, event: 'inlane', index: 1 },
  { x: 22, y: 690, radius: 15, event: 'outlane', index: 0 },
  { x: 384, y: 690, radius: 15, event: 'outlane', index: 1 },
];

/** Trou de la grotte et tourbillon ; `eject` est la vitesse donnée à la bille qui en ressort. */
export const HOLES = [
  { x: 383, y: 450, radius: 13, event: 'cave', eject: [-330, 90] },
  { x: 203, y: 428, radius: 11, event: 'maelstrom', eject: [40, 260] },
] as const;
export const CAVE = 0;
export const MAELSTROM = 1;

export const FLIPPER = { length: 62, thick: 8, thin: 5, rest: 0.49, up: -0.5, riseSpeed: 19, fallSpeed: 11 };
export const FLIPPER_PIVOTS: Point[] = [[128, 742], [278, 742]];

/** Chemin d'une passerelle : positions et longueur parcourue, à pas serrés. */
export interface Rail {
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  at: Float64Array;
  length: number;
}

const RAIL_STEPS = 10;

/** Fait passer une courbe douce (Catmull-Rom) par les points donnés. */
const rail = (points: readonly (readonly [number, number, number])[]): Rail => {
  const count = (points.length - 1) * RAIL_STEPS + 1;
  const path: Rail = { x: new Float64Array(count), y: new Float64Array(count), z: new Float64Array(count), at: new Float64Array(count), length: 0 };
  const axes = [path.x, path.y, path.z];
  for (let step = 0; step < count; step += 1) {
    const from = Math.min(points.length - 2, Math.floor(step / RAIL_STEPS));
    const t = step / RAIL_STEPS - from;
    const p = [from - 1, from, from + 1, from + 2].map((index) => points[Math.max(0, Math.min(points.length - 1, index))]);
    axes.forEach((axis, k) => {
      axis[step] = 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3);
    });
    if (step > 0) path.at[step] = path.at[step - 1] + Math.hypot(path.x[step] - path.x[step - 1], path.y[step] - path.y[step - 1], path.z[step] - path.z[step - 1]);
  }
  path.length = path.at[count - 1];
  return path;
};

/** La jetée (à gauche) et l'escalier du phare, qui rendent la bille au couloir intérieur. */
export const RAILS: Rail[] = [
  rail([[118, 440, 0], [110, 395, 14], [98, 340, 34], [80, 285, 48], [58, 240, 54], [36, 224, 54], [19, 244, 52], [17, 310, 48], [18, 480, 34], [28, 560, 22], [54, 598, 8]]),
  rail([
    [288, 440, 0], [295, 395, 14], [300, 340, 30], [297, 285, 42], [301, 238, 50], [335, 213, 56], [372, 250, 60], [335, 287, 62],
    [298, 250, 62], [335, 211, 61], [374, 246, 58], [386, 320, 50], [388, 480, 34], [378, 560, 22], [352, 598, 8],
  ]),
];
