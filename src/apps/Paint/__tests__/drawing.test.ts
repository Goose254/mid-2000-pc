import { describe, expect, it } from 'vitest';
import {
  Bitmap,
  Color,
  createBitmap,
  cropBitmap,
  formatColor,
  getPixel,
  parseColor,
  pasteBitmap,
  resizeCanvas,
  skewBitmap,
  stretchBitmap,
  transformBitmap,
} from '../bitmap';
import { curvePoints, drawEllipse, drawPath, drawPolygon, drawRectangle, drawRoundedRectangle, floodFill, rectBetween } from '../shapes';

const WHITE: Color = [255, 255, 255, 255];
const BLACK: Color = [0, 0, 0, 255];
const RED: Color = [255, 0, 0, 255];

/** Dessine l'image en caractères : `.` blanc, `#` noir, `r` rouge, espace transparent. */
const print = (bitmap: Bitmap): string[] =>
  Array.from({ length: bitmap.height }, (_, y) =>
    Array.from({ length: bitmap.width }, (__, x) => {
      const [red, green, , alpha] = getPixel(bitmap, x, y);
      return alpha === 0 ? ' ' : green === 255 ? '.' : red === 255 ? 'r' : '#';
    }).join('')
  );

const canvas = (width: number, height: number) => createBitmap(width, height, WHITE);

describe('tracés', () => {
  it('trace une ligne sans trou', () => {
    const bitmap = canvas(4, 3);
    drawPath(bitmap, [{ x: 0, y: 0 }, { x: 3, y: 2 }], { shape: 'square', size: 1 }, BLACK);
    expect(print(bitmap)).toEqual(['#...', '.##.', '...#']);
  });

  it('sort de la feuille sans erreur', () => {
    const bitmap = canvas(3, 1);
    drawPath(bitmap, [{ x: -5, y: 0 }, { x: 9, y: 0 }], { shape: 'round', size: 5 }, BLACK);
    expect(print(bitmap)).toEqual(['###']);
  });

  it('dessine contour et intérieur', () => {
    const bitmap = canvas(5, 4);
    drawRectangle(bitmap, rectBetween({ x: 4, y: 3 }, { x: 0, y: 0 }), { outline: BLACK, fill: RED, lineWidth: 1 });
    expect(print(bitmap)).toEqual(['#####', '#rrr#', '#rrr#', '#####']);
  });

  it('dessine une ellipse symétrique dont le contour est fermé', () => {
    const bitmap = canvas(9, 7);
    drawEllipse(bitmap, { x: 0, y: 0, width: 9, height: 7 }, { outline: BLACK, fill: null, lineWidth: 1 });
    const rows = print(bitmap);
    expect(rows).toEqual([...rows].reverse());
    floodFill(bitmap, { x: 4, y: 3 }, RED);
    expect(print(bitmap)[0][0]).toBe('.');
  });

  it('arrondit les coins', () => {
    const bitmap = canvas(12, 12);
    drawRoundedRectangle(bitmap, { x: 0, y: 0, width: 12, height: 12 }, { outline: null, fill: BLACK, lineWidth: 1 });
    expect(getPixel(bitmap, 0, 0)).toEqual(WHITE);
    expect(getPixel(bitmap, 6, 0)).toEqual(BLACK);
  });

  it('remplit un polygone', () => {
    const bitmap = canvas(5, 5);
    drawPolygon(bitmap, [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 4 }], { outline: BLACK, fill: RED, lineWidth: 1 });
    expect(print(bitmap)).toEqual(['#####', '#rr#.', '#r#..', '##...', '#....']);
  });

  it('fait passer une courbe par ses extrémités', () => {
    const points = curvePoints({ x: 0, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }, { x: 10, y: 0 });
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[points.length - 1]).toEqual({ x: 10, y: 0 });
  });

  it('remplit jusqu\'aux bords d\'une autre couleur', () => {
    const bitmap = canvas(5, 3);
    drawPath(bitmap, [{ x: 2, y: 0 }, { x: 2, y: 2 }], { shape: 'square', size: 1 }, BLACK);
    floodFill(bitmap, { x: 0, y: 1 }, RED);
    expect(print(bitmap)).toEqual(['rr#..', 'rr#..', 'rr#..']);
  });
});

describe('images', () => {
  const sample = () => {
    const bitmap = canvas(3, 2);
    bitmap.data.set(BLACK, 0);
    return bitmap;
  };

  it('pivotent et se retournent', () => {
    expect(print(transformBitmap(sample(), 'rotate90'))).toEqual(['.#', '..', '..']);
    expect(print(transformBitmap(sample(), 'rotate270'))).toEqual(['..', '..', '#.']);
    expect(print(transformBitmap(sample(), 'rotate180'))).toEqual(['...', '..#']);
    expect(print(transformBitmap(sample(), 'flipHorizontal'))).toEqual(['..#', '...']);
    expect(print(transformBitmap(sample(), 'invert'))).toEqual(['.##', '###']);
  });

  it('se découpent et se collent, la couleur ignorée restant transparente', () => {
    const piece = cropBitmap(sample(), { x: 0, y: 0, width: 2, height: 1 });
    const target = createBitmap(3, 1, RED);
    pasteBitmap(target, piece, { x: 1, y: 0 }, WHITE);
    expect(print(target)).toEqual(['r#r']);
  });

  it('changent de taille', () => {
    expect(print(resizeCanvas(sample(), 4, 1, RED))).toEqual(['#..r']);
    expect(print(stretchBitmap(sample(), 6, 2))).toEqual(['##....', '......']);
    expect(print(skewBitmap(createBitmap(2, 2, BLACK), 45, 0, WHITE))).toEqual(['.##.', '##..']);
  });

  it('lisent et écrivent les couleurs', () => {
    expect(parseColor('#ff8000')).toEqual([255, 128, 0, 255]);
    expect(formatColor([255, 128, 0, 255])).toBe('#ff8000');
  });
});
