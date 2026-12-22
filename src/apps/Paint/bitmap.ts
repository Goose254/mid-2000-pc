/** Images de Paint : des points sans lissage, comme sous Windows XP. */

/** Même forme qu'`ImageData`, que l'on peut donc passer telle quelle. */
export interface Bitmap {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Rouge, vert, bleu, opacité. */
export type Color = readonly [number, number, number, number];

export interface Point {
  x: number;
  y: number;
}

export interface Rect extends Point {
  width: number;
  height: number;
}

export const parseColor = (hex: string): Color => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
  255,
];

export const formatColor = ([r, g, b]: Color): string =>
  `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;

const TRANSPARENT: Color = [0, 0, 0, 0];

export const createBitmap = (width: number, height: number, color: Color = TRANSPARENT): Bitmap => {
  const data = new Uint8ClampedArray(width * height * 4);
  if (color[3] > 0) for (let i = 0; i < data.length; i += 4) data.set(color, i);
  return { width, height, data };
};

export const cloneBitmap = ({ width, height, data }: Bitmap): Bitmap => ({ width, height, data: data.slice() });

export const getPixel = ({ width, height, data }: Bitmap, x: number, y: number): Color => {
  if (x < 0 || y < 0 || x >= width || y >= height) return TRANSPARENT;
  const i = (y * width + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
};

export const setPixel = ({ width, height, data }: Bitmap, x: number, y: number, color: Color): void => {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  data.set(color, (y * width + x) * 4);
};

export const sameColor = (a: Color, b: Color): boolean => a.every((channel, index) => channel === b[index]);

/** Construit une image point par point. */
const mapBitmap = (width: number, height: number, read: (x: number, y: number) => Color): Bitmap => {
  const result = createBitmap(width, height);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) setPixel(result, x, y, read(x, y));
  return result;
};

/** Morceau d'image ; hors de l'image, transparent. */
export const cropBitmap = (bitmap: Bitmap, { x, y, width, height }: Rect): Bitmap =>
  mapBitmap(width, height, (px, py) => getPixel(bitmap, x + px, y + py));

/** Pose une image sur une autre ; ses points transparents, et ceux de couleur `ignored`, n'y laissent rien. */
export const pasteBitmap = (target: Bitmap, source: Bitmap, at: Point, ignored?: Color): void => {
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      const color = getPixel(source, x, y);
      if (color[3] > 0 && !(ignored && sameColor(color, ignored))) setPixel(target, at.x + x, at.y + y, color);
    }
  }
};

/** Change la taille de la feuille : l'image garde sa place, `background` remplit le reste. */
export const resizeCanvas = (bitmap: Bitmap, width: number, height: number, background: Color): Bitmap => {
  const result = createBitmap(width, height, background);
  pasteBitmap(result, bitmap, { x: 0, y: 0 });
  return result;
};

/** Étire une image, au point le plus proche. */
export const stretchBitmap = (bitmap: Bitmap, width: number, height: number): Bitmap =>
  mapBitmap(width, height, (x, y) =>
    getPixel(bitmap, Math.floor((x * bitmap.width) / width), Math.floor((y * bitmap.height) / height))
  );

/** Incline une image ; elle s'agrandit pour garder ses coins. */
export const skewBitmap = (bitmap: Bitmap, horizontal: number, vertical: number, background: Color): Bitmap => {
  const slide = (source: Bitmap, degrees: number): Bitmap => {
    const slope = Math.tan((degrees * Math.PI) / 180);
    const extra = Math.ceil(Math.abs(slope) * source.height);
    return mapBitmap(source.width + extra, source.height, (x, y) => {
      const offset = Math.round(slope * (source.height - 1 - y)) + (slope < 0 ? extra : 0);
      const color = getPixel(source, x - offset, y);
      return color[3] === 0 ? background : color;
    });
  };
  const slid = slide(bitmap, horizontal);
  return vertical === 0 ? slid : transposeBitmap(slide(transposeBitmap(slid), vertical));
};

const transposeBitmap = (bitmap: Bitmap): Bitmap =>
  mapBitmap(bitmap.height, bitmap.width, (x, y) => getPixel(bitmap, y, x));

export type Transform = 'flipHorizontal' | 'flipVertical' | 'rotate90' | 'rotate180' | 'rotate270' | 'invert';

/** Noir et blanc, sans nuances. */
export const toMonochrome = (bitmap: Bitmap): Bitmap => {
  const result = cloneBitmap(bitmap);
  for (let index = 0; index < result.data.length; index += 4) result.data.fill(isLight(result.data[index], result.data[index + 1], result.data[index + 2]) ? 255 : 0, index, index + 3);
  return result;
};

const isLight = (r: number, g: number, b: number): boolean => 0.3 * r + 0.59 * g + 0.11 * b >= 128;

/** Le noir ou le blanc le plus proche d'une couleur. */
export const monochromeOf = (hex: string): string => {
  const [r, g, b] = parseColor(hex);
  return isLight(r, g, b) ? '#ffffff' : '#000000';
};

export const transformBitmap = (bitmap: Bitmap, transform: Transform): Bitmap => {
  const { width, height } = bitmap;
  switch (transform) {
    case 'flipHorizontal':
      return mapBitmap(width, height, (x, y) => getPixel(bitmap, width - 1 - x, y));
    case 'flipVertical':
      return mapBitmap(width, height, (x, y) => getPixel(bitmap, x, height - 1 - y));
    case 'rotate90':
      return mapBitmap(height, width, (x, y) => getPixel(bitmap, y, height - 1 - x));
    case 'rotate180':
      return mapBitmap(width, height, (x, y) => getPixel(bitmap, width - 1 - x, height - 1 - y));
    case 'rotate270':
      return mapBitmap(height, width, (x, y) => getPixel(bitmap, width - 1 - y, x));
    case 'invert':
      return mapBitmap(width, height, (x, y) => {
        const [r, g, b, a] = getPixel(bitmap, x, y);
        return [255 - r, 255 - g, 255 - b, a];
      });
  }
};
