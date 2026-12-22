/** Place des fenêtres internes. */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export type Area = Pick<Rect, 'width' | 'height'>;

/** Une fenêtre décale la suivante de la hauteur de sa barre de titre. */
const STEP = 30;
export const MIN: Area = { width: 130, height: 60 };
export const MINIMIZED: Area = { width: 160, height: 30 };

/** Cascade : chacune aux trois quarts de la surface. */
export const cascade = (count: number, { width, height }: Area): Rect[] =>
  Array.from({ length: count }, (_, index) => ({
    x: index * STEP,
    y: index * STEP,
    width: Math.max(MIN.width, Math.round(width * 0.75)),
    height: Math.max(MIN.height, Math.round(height * 0.75)),
  }));

/** Mosaïque : des bandes l'une sous l'autre (`horizontal`), ou côte à côte. */
export const tile = (count: number, { width, height }: Area, direction: 'horizontal' | 'vertical'): Rect[] =>
  Array.from({ length: count }, (_, index) => {
    const at = (length: number, step: number) => Math.round((length * step) / count);
    return direction === 'horizontal'
      ? { x: 0, y: at(height, index), width, height: at(height, index + 1) - at(height, index) }
      : { x: at(width, index), y: 0, width: at(width, index + 1) - at(width, index), height };
  });

export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

/** Tire un bord ou un coin ; le bord opposé ne bouge pas. */
export const resize = ({ x, y, width, height }: Rect, edge: Edge, dx: number, dy: number): Rect => {
  const nextWidth = Math.max(MIN.width, width + (edge.includes('e') ? dx : edge.includes('w') ? -dx : 0));
  const nextHeight = Math.max(MIN.height, height + (edge.includes('s') ? dy : edge.includes('n') ? -dy : 0));
  return {
    x: edge.includes('w') ? x + width - nextWidth : x,
    y: edge.includes('n') ? y + height - nextHeight : y,
    width: nextWidth,
    height: nextHeight,
  };
};
