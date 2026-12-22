import { RAILS, TABLE_HEIGHT, TABLE_WIDTH } from './table';

/** Taille de l'image de la table, avant mise à l'échelle. */
export const VIEW_WIDTH = 420;
export const VIEW_HEIGHT = 592;

/** L'œil du joueur : penché de `PITCH` sur la table, à `DISTANCE` de son milieu. */
const PITCH = 1.02;
const DISTANCE = 1750;
const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);

/** Profondeur d'un point : ce qui est loin est petit. */
const depth = (y: number, z: number): number => DISTANCE + (TABLE_HEIGHT / 2 - y) * COS - z * SIN;

const rawX = (x: number, y: number, z: number): number => (x - TABLE_WIDTH / 2) / depth(y, z);
const rawY = (y: number, z: number): number => -((TABLE_HEIGHT / 2 - y) * SIN + z * COS) / depth(y, z);

const TOP = rawY(-8, 40);
const BOTTOM = rawY(TABLE_HEIGHT + 4, 0);
const ZOOM = Math.min((VIEW_WIDTH - 8) / (2 * rawX(TABLE_WIDTH + 12, TABLE_HEIGHT, 14)), VIEW_HEIGHT / (BOTTOM - TOP));

/** Projection d'un point de la table sur l'image. */
export const screenX = (x: number, y: number, z = 0): number => VIEW_WIDTH / 2 + ZOOM * rawX(x, y, z);
export const screenY = (y: number, z = 0): number => (rawY(y, z) - TOP) * ZOOM;
/** Taille à l'image d'une unité de la table, à cet endroit. */
export const scaleAt = (y: number, z = 0): number => ZOOM / depth(y, z);

/** Une face est vue si elle regarde l'œil, du côté du joueur et au milieu de la largeur. */
export const isFacing = (x: number, y: number, nx: number, ny: number): boolean =>
  nx * (TABLE_WIDTH / 2 - x) + ny * (TABLE_HEIGHT / 2 + DISTANCE * COS - y) > 0;

/** Points d'une passerelle déjà projetés : ses deux fils et son ombre. */
export interface ScreenRail {
  left: [number, number][];
  right: [number, number][];
  ground: [number, number][];
}

export const SCREEN_RAILS: ScreenRail[] = RAILS.map(({ x, y, z }) => {
  const lines: ScreenRail = { left: [], right: [], ground: [] };
  for (let index = 0; index < x.length; index += 1) {
    const before = Math.max(0, index - 1);
    const after = Math.min(x.length - 1, index + 1);
    const length = Math.hypot(x[after] - x[before], y[after] - y[before]) || 1;
    const nx = -(y[after] - y[before]) / length;
    const ny = (x[after] - x[before]) / length;
    // Large à l'entrée, la rampe se resserre en deux fils.
    const half = Math.max(7.5, 19 - index * 1.1);
    const at = (side: number): [number, number] => {
      const py = y[index] + side * ny * half;
      return [screenX(x[index] + side * nx * half, py, z[index]), screenY(py, z[index])];
    };
    lines.left.push(at(1));
    lines.right.push(at(-1));
    lines.ground.push([screenX(x[index] + z[index] * 0.25, y[index] + z[index] * 0.2), screenY(y[index] + z[index] * 0.2)]);
  }
  return lines;
});
