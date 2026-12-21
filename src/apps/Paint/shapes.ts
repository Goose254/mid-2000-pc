/** Tracés de Paint, posés point par point sur une image. */
import { Bitmap, Color, getPixel, Point, Rect, sameColor, setPixel } from './bitmap';

/** Forme de la mine : carré, disque, ou trait oblique du pinceau. */
export type NibShape = 'square' | 'round' | 'slash' | 'backslash';

export interface Nib {
  shape: NibShape;
  size: number;
}

/** Points que couvre une mine autour de sa position. */
const nibPoints = ({ shape, size }: Nib): Point[] => {
  const points: Point[] = [];
  const start = -Math.floor(size / 2);
  const radius = size / 2;
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const isInside =
        shape === 'square' ||
        (shape === 'round' && Math.hypot(column + 0.5 - radius, row + 0.5 - radius) <= radius) ||
        (shape === 'slash' && (column === size - 1 - row || column === size - row)) ||
        (shape === 'backslash' && (column === row || column === row + 1));
      if (isInside) points.push({ x: start + column, y: start + row });
    }
  }
  return points;
};

/** Passe par tous les points d'un segment (Bresenham). */
const walkLine = (from: Point, to: Point, visit: (x: number, y: number) => void): void => {
  let { x, y } = from;
  const dx = Math.abs(to.x - x);
  const dy = -Math.abs(to.y - y);
  const stepX = x < to.x ? 1 : -1;
  const stepY = y < to.y ? 1 : -1;
  let error = dx + dy;
  for (;;) {
    visit(x, y);
    if (x === to.x && y === to.y) return;
    const doubled = 2 * error;
    if (doubled >= dy) {
      error += dy;
      x += stepX;
    }
    if (doubled <= dx) {
      error += dx;
      y += stepY;
    }
  }
};

export const drawPath = (bitmap: Bitmap, points: Point[], nib: Nib, color: Color): void => {
  const stamp = nibPoints(nib);
  const visit = (x: number, y: number) => stamp.forEach((dot) => setPixel(bitmap, x + dot.x, y + dot.y, color));
  if (points.length === 1) visit(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) walkLine(points[i - 1], points[i], visit);
};

/** Gomme de couleur : ne remplace que les points de couleur `target`. */
export const replaceAlong = (bitmap: Bitmap, from: Point, to: Point, nib: Nib, target: Color, color: Color): void => {
  const stamp = nibPoints(nib);
  walkLine(from, to, (x, y) =>
    stamp.forEach((dot) => {
      if (sameColor(getPixel(bitmap, x + dot.x, y + dot.y), target)) setPixel(bitmap, x + dot.x, y + dot.y, color);
    })
  );
};

/** Rectangle entre deux points, bornes comprises, quel que soit leur ordre. */
export const rectBetween = (a: Point, b: Point): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x) + 1,
  height: Math.abs(a.y - b.y) + 1,
});

/** Points d'une courbe de Bézier à deux poignées. */
export const curvePoints = (start: Point, first: Point, second: Point, end: Point): Point[] =>
  Array.from({ length: 65 }, (_, index) => {
    const t = index / 64;
    const u = 1 - t;
    const blend = (axis: 'x' | 'y') =>
      Math.round(
        u ** 3 * start[axis] + 3 * u * u * t * first[axis] + 3 * u * t * t * second[axis] + t ** 3 * end[axis]
      );
    return { x: blend('x'), y: blend('y') };
  });

/** Contour, intérieur, ou les deux. */
export interface ShapeStyle {
  outline: Color | null;
  fill: Color | null;
  lineWidth: number;
}

/** Remplit une forme décrite par un test, son contour étant ce qui la borde. */
const drawShape = (
  bitmap: Bitmap,
  { x, y, width, height }: Rect,
  { outline, fill, lineWidth }: ShapeStyle,
  /** Le point est-il dans la forme, une fois ses bords rentrés de `inset` ? */
  contains: (x: number, y: number, inset: number) => boolean
): void => {
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      if (!contains(column, row, 0)) continue;
      const isInterior = contains(column, row, lineWidth);
      const color = outline && !isInterior ? outline : fill;
      if (color) setPixel(bitmap, x + column, y + row, color);
    }
  }
};

export const drawRectangle = (bitmap: Bitmap, rect: Rect, style: ShapeStyle): void =>
  drawShape(
    bitmap,
    rect,
    style,
    (x, y, inset) => x >= inset && y >= inset && x < rect.width - inset && y < rect.height - inset
  );

export const drawEllipse = (bitmap: Bitmap, rect: Rect, style: ShapeStyle): void => {
  const radiusX = rect.width / 2;
  const radiusY = rect.height / 2;
  drawShape(bitmap, rect, style, (x, y, inset) => {
    const a = radiusX - inset;
    const b = radiusY - inset;
    if (a <= 0 || b <= 0) return false;
    return ((x + 0.5 - radiusX) / a) ** 2 + ((y + 0.5 - radiusY) / b) ** 2 <= 1;
  });
};

export const drawRoundedRectangle = (bitmap: Bitmap, rect: Rect, style: ShapeStyle): void => {
  const corner = Math.min(9, rect.width / 2, rect.height / 2);
  drawShape(bitmap, rect, style, (x, y, inset) => {
    const radius = Math.max(0, corner - inset);
    // Distance au rectangle intérieur dont les coins sont les centres des arrondis.
    const dx = Math.max(corner - x - 0.5, x + 0.5 - (rect.width - corner), 0);
    const dy = Math.max(corner - y - 0.5, y + 0.5 - (rect.height - corner), 0);
    if (x < inset || y < inset || x >= rect.width - inset || y >= rect.height - inset) return false;
    return dx === 0 || dy === 0 || Math.hypot(dx, dy) <= radius;
  });
};

/** Le point est-il dans le polygone ? (règle pair-impair) */
export const isInsidePolygon = (points: Point[], x: number, y: number): boolean =>
  points.reduce((isInside, point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    const crosses =
      point.y > y !== previous.y > y &&
      x < ((previous.x - point.x) * (y - point.y)) / (previous.y - point.y) + point.x;
    return crosses ? !isInside : isInside;
  }, false);

export const boundsOf = (points: Point[]): Rect => {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return rectBetween({ x: Math.min(...xs), y: Math.min(...ys) }, { x: Math.max(...xs), y: Math.max(...ys) });
};

export const drawPolygon = (bitmap: Bitmap, points: Point[], { outline, fill, lineWidth }: ShapeStyle): void => {
  if (fill) {
    const { x, y, width, height } = boundsOf(points);
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) {
        if (isInsidePolygon(points, column, row)) setPixel(bitmap, column, row, fill);
      }
    }
  }
  const edge = outline ?? fill;
  if (edge) drawPath(bitmap, [...points, points[0]], { shape: 'round', size: outline ? lineWidth : 1 }, edge);
};

/** Remplit la zone d'une seule couleur qui contient le point. */
export const floodFill = (bitmap: Bitmap, start: Point, color: Color): void => {
  const target = getPixel(bitmap, start.x, start.y);
  if (target[3] === 0 || sameColor(target, color)) return;
  const stack = [start];
  while (stack.length > 0) {
    const { x, y } = stack.pop()!;
    if (!sameColor(getPixel(bitmap, x, y), target)) continue;
    // Toute la ligne d'un coup, puis ses voisines du dessus et du dessous.
    let left = x;
    while (sameColor(getPixel(bitmap, left - 1, y), target)) left -= 1;
    for (let column = left; sameColor(getPixel(bitmap, column, y), target); column += 1) {
      setPixel(bitmap, column, y, color);
      stack.push({ x: column, y: y - 1 }, { x: column, y: y + 1 });
    }
  }
};

/** Nuage de l'aérographe. */
export const spray = (bitmap: Bitmap, at: Point, size: number, color: Color, random = Math.random): void => {
  const radius = size / 2;
  for (let dot = 0; dot < size; dot += 1) {
    const angle = random() * 2 * Math.PI;
    const distance = Math.sqrt(random()) * radius;
    setPixel(bitmap, Math.round(at.x + Math.cos(angle) * distance), Math.round(at.y + Math.sin(angle) * distance), color);
  }
};
