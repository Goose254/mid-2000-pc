import { describe, expect, it } from 'vitest';
import { arrangeWindows } from '../arrangeWindows';

const AREA = { width: 1200, height: 800 };

describe('arrangeWindows', () => {
  it('ne place rien sans fenêtre', () => {
    expect(arrangeWindows(0, AREA, 'cascade')).toEqual([]);
  });

  it('décale les fenêtres en cascade sans sortir de la zone', () => {
    const places = arrangeWindows(20, AREA, 'cascade');
    expect(places[1].position).toEqual({ x: 26, y: 26 });
    for (const { position, size } of places) {
      expect(position.x + size.width).toBeLessThanOrEqual(AREA.width);
      expect(position.y + size.height).toBeLessThanOrEqual(AREA.height);
    }
  });

  it('empile en mosaïque horizontale, juxtapose en mosaïque verticale', () => {
    expect(arrangeWindows(2, AREA, 'horizontal')).toEqual([
      { position: { x: 0, y: 0 }, size: { width: 1200, height: 400 } },
      { position: { x: 0, y: 400 }, size: { width: 1200, height: 400 } },
    ]);
    expect(arrangeWindows(2, AREA, 'vertical')).toEqual([
      { position: { x: 0, y: 0 }, size: { width: 600, height: 800 } },
      { position: { x: 600, y: 0 }, size: { width: 600, height: 800 } },
    ]);
  });

  it('forme une grille qui couvre toute la zone', () => {
    const places = arrangeWindows(5, AREA, 'vertical');
    expect(places).toHaveLength(5);
    const covered = places.reduce((sum, { size }) => sum + size.width * size.height, 0);
    expect(covered).toBe(AREA.width * AREA.height);
  });
});
