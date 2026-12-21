import { beforeEach, describe, expect, it } from 'vitest';
import { Color, createBitmap, getPixel, setPixel } from '../bitmap';
import { PaintDocument } from '../paintDocument';

const WHITE: Color = [255, 255, 255, 255];
const BLACK: Color = [0, 0, 0, 255];
let doc: PaintDocument;

/** Points noirs de ce qui est affiché. */
const ink = (): string[] => {
  const shown = doc.render();
  const points: string[] = [];
  for (let y = 0; y < shown.height; y += 1) {
    for (let x = 0; x < shown.width; x += 1) if (getPixel(shown, x, y)[0] === 0) points.push(`${x},${y}`);
  }
  return points;
};

beforeEach(() => {
  doc = new PaintDocument(createBitmap(6, 4, WHITE));
  doc.draw((bitmap) => setPixel(bitmap, 1, 1, BLACK));
});

describe('PaintDocument', () => {
  it('annule et répète', () => {
    doc.undo();
    expect(ink()).toEqual([]);
    expect(doc.canUndo).toBe(false);
    doc.redo();
    expect(ink()).toEqual(['1,1']);
  });

  it('déplace une sélection en laissant le fond, puis la pose', () => {
    doc.select({ x: 0, y: 0, width: 3, height: 3 });
    doc.moveSelection({ x: 3, y: 1 });
    expect(ink()).toEqual(['4,2']);
    doc.deselect();
    expect(ink()).toEqual(['4,2']);
    doc.undo();
    expect(ink()).toEqual(['1,1']);
  });

  it('laisse voir le dessous d\'une sélection transparente', () => {
    doc.select({ x: 3, y: 0, width: 3, height: 3 });
    doc.moveSelection({ x: 0, y: 0 });
    expect(ink()).toEqual([]);
    doc.isTransparent = true;
    expect(ink()).toEqual(['1,1']);
  });

  it('coupe et colle, en agrandissant la feuille au besoin', () => {
    doc.selectAll();
    doc.copySelection();
    doc.deleteSelection();
    expect(ink()).toEqual([]);
    const small = new PaintDocument(createBitmap(2, 2, WHITE));
    small.pasteImage();
    expect([small.bitmap.width, small.bitmap.height]).toEqual([6, 4]);
    expect(small.selection?.isFloating).toBe(true);
  });

  it('borne la sélection à la feuille et ignore celle qui est dehors', () => {
    doc.select({ x: 4, y: 2, width: 50, height: 50 });
    expect(doc.selection?.pixels).toMatchObject({ width: 2, height: 2 });
    doc.select({ x: 20, y: 20, width: 5, height: 5 });
    expect(doc.selection).toBeNull();
  });

  it('ne garde d\'une sélection libre que l\'intérieur du tracé', () => {
    doc.selectShape([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 4 }]);
    const { pixels } = doc.selection!;
    expect(getPixel(pixels, 3, 3)[3]).toBe(0);
    expect(getPixel(pixels, 1, 1)).toEqual(BLACK);
  });

  it('transforme la sélection seule, ou toute l\'image', () => {
    doc.transform('flipHorizontal');
    expect(ink()).toEqual(['4,1']);
    doc.select({ x: 3, y: 0, width: 3, height: 3 });
    doc.transform('flipVertical');
    expect(ink()).toEqual(['4,1']);
    doc.transform('rotate90');
    expect(ink()).toEqual(['4,1']);
  });
});
