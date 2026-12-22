/** Géométrie de la Loupe : calculs purs, sans page ni store. */

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}
export type Rect = Point & Size;

export type Edge = 'top' | 'bottom' | 'left' | 'right';
export type Dock = Edge | 'none';

/** Place de la Loupe : bande contre un bord, ou petite fenêtre flottante. */
export interface Placement {
  dock: Dock;
  /** Épaisseur de la bande, bordure comprise. */
  thickness: number;
  floating: Rect;
}

export const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export const MIN_THICKNESS = 32;
export const MIN_FLOATING: Size = { width: 96, height: 64 };

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/** Une bande ne prend jamais plus de la moitié de l'écran. */
export const clampThickness = (thickness: number, dock: Edge, area: Size): number =>
  Math.round(clamp(thickness, MIN_THICKNESS, Math.max(MIN_THICKNESS, (dock === 'top' || dock === 'bottom' ? area.height : area.width) / 2)));

/** Rectangle de la Loupe dans la zone de travail (l'écran sans la barre des tâches). */
export const lensRect = ({ dock, thickness, floating }: Placement, area: Size): Rect => {
  if (dock === 'none') {
    const width = Math.min(floating.width, area.width);
    const height = Math.min(floating.height, area.height);
    return { x: clamp(floating.x, 0, area.width - width), y: clamp(floating.y, 0, area.height - height), width, height };
  }
  const size = clampThickness(thickness, dock, area);
  const isFlat = dock === 'top' || dock === 'bottom';
  return {
    x: dock === 'right' ? area.width - size : 0,
    y: dock === 'bottom' ? area.height - size : 0,
    width: isFlat ? area.width : size,
    height: isFlat ? size : area.height,
  };
};

/** Bord où la Loupe s'ancre quand on la lâche à ce point ; loin des bords, elle flotte. */
export const dockAt = ({ x, y }: Point, area: Size, reach: number): Dock => {
  const distances: [Edge, number][] = [
    ['top', y],
    ['bottom', area.height - y],
    ['left', x],
    ['right', area.width - x],
  ];
  const [edge, distance] = distances.reduce((best, next) => (next[1] < best[1] ? next : best));
  return distance <= reach ? edge : 'none';
};

/** Coin haut gauche de ce que montre la Loupe : centré sur le point suivi, sans sortir de l'écran. */
export const viewOrigin = (focus: Point, level: number, lens: Size, screen: Size): Point => {
  const along = (at: number, length: number, total: number): number => {
    const shown = length / level;
    // Une Loupe plus grande que l'écran agrandi le montre en son milieu.
    return shown >= total ? (total - shown) / 2 : Math.round(clamp(at - shown / 2, 0, total - shown));
  };
  return { x: along(focus.x, lens.width, screen.width), y: along(focus.y, lens.height, screen.height) };
};

/** Point à suivre pour un contrôle : son milieu, ou son début s'il ne tient pas dans la Loupe. */
export const focusPoint = (target: Rect, level: number, lens: Size): Point => {
  const along = (start: number, length: number, shown: number): number => start + Math.min(length, shown) / 2;
  return { x: along(target.x, target.width, lens.width / level), y: along(target.y, target.height, lens.height / level) };
};

/** Vrai si les deux rectangles se touchent. */
export const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
