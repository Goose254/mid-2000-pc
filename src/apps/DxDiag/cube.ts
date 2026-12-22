/** Géométrie du cube de « Tester Direct3D ». */
type Vector = [number, number, number];

/** Un coin de chaque face, puis ses deux bords : la texture s'y lit à l'endroit. */
const FACES: { corner: Vector; across: Vector; down: Vector }[] = [
  { corner: [-1, 1, 1], across: [2, 0, 0], down: [0, -2, 0] },
  { corner: [1, 1, -1], across: [-2, 0, 0], down: [0, -2, 0] },
  { corner: [1, 1, 1], across: [0, 0, -2], down: [0, -2, 0] },
  { corner: [-1, 1, -1], across: [0, 0, 2], down: [0, -2, 0] },
  { corner: [-1, 1, -1], across: [2, 0, 0], down: [0, 0, 2] },
  { corner: [-1, -1, 1], across: [2, 0, 0], down: [0, 0, -2] },
];
/** Distance de l'œil au centre du cube. */
const EYE = 6;

const turn = ([x, y, z]: Vector, yaw: number, pitch: number): Vector => {
  const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [x * Math.cos(yaw) + z * Math.sin(yaw), y * Math.cos(pitch) - depth * Math.sin(pitch), y * Math.sin(pitch) + depth * Math.cos(pitch)];
};

export interface Face {
  /** Éclairement, de 0 à 1. */
  light: number;
  /** Position à l'écran d'un point de la texture (0 à 1) ; l'unité est le demi-côté du cube. */
  at: (u: number, v: number) => [x: number, y: number];
}

/** Faces tournées vers l'œil : le cube est convexe, elles ne se cachent pas entre elles. */
export const visibleFaces = (yaw: number, pitch: number): Face[] =>
  FACES.flatMap(({ corner, across, down }) => {
    const point = (u: number, v: number): Vector => turn([0, 1, 2].map((axis) => corner[axis] + across[axis] * u + down[axis] * v) as Vector, yaw, pitch);
    const center = point(0.5, 0.5);
    // Le centre d'une face d'un cube de demi-côté 1 est aussi sa normale.
    const facing = center[2] * EYE - 1;
    if (facing <= 0) return [];
    return [{
      light: 0.35 + 0.65 * Math.max(0, center[2]),
      at: (u, v) => {
        const [x, y, z] = point(u, v);
        const scale = EYE / (EYE - z);
        return [x * scale, -y * scale];
      },
    }];
  });

/** Aller et retour entre 0 et `range` : la boîte qui rebondit. */
export const bounce = (distance: number, range: number): number => {
  const position = distance % (2 * range);
  return position > range ? 2 * range - position : position;
};
