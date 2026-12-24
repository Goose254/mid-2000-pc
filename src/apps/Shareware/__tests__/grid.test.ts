import { describe, expect, it } from 'vitest';

import { CELL, Grid, Point } from '../cassebureau/grid';

const SCREEN = { width: 1280, height: 800 };
const grid = () => new Grid(SCREEN.width, SCREEN.height);
const cut = (target: Grid, points: Point[]) => points.slice(1).forEach((point, index) => target.line(points[index], point, 3));
const spread = (values: number[]) => Math.max(...values) - Math.min(...values);

describe('la vitre du Casse-bureau', () => {
  it('ne laisse rien tomber tant que tout se tient', () => {
    const glass = grid();
    glass.disc({ x: 300, y: 300 }, 40);
    cut(glass, [{ x: 100, y: 100 }, { x: 600, y: 100 }, { x: 600, y: 500 }]);
    expect(glass.takeLoose()).toEqual([]);
    expect(glass.isHole(300, 300)).toBe(true);
    expect(glass.isHole(300, 200)).toBe(false);
    expect(glass.isHole(-5, 10)).toBe(true);
  });

  it('fait tomber le morceau dont on a fait le tour, en biais aussi', () => {
    const glass = grid();
    cut(glass, [{ x: 200, y: 300 }, { x: 420, y: 140 }, { x: 700, y: 330 }, { x: 450, y: 610 }, { x: 200, y: 300 }]);
    const [piece, ...others] = glass.takeLoose();
    expect(others).toEqual([]);
    // Un losange, à la largeur du trait près.
    expect(piece.outline.length).toBeLessThan(40);
    expect(spread(piece.outline.map(({ x }) => x))).toBeGreaterThan(470);
    expect(spread(piece.outline.map(({ y }) => y))).toBeGreaterThan(440);
    expect(piece.area).toBeGreaterThan(100_000);
    expect(piece.center.x).toBeGreaterThan(400);
    expect(piece.center.x).toBeLessThan(490);
    // Sa place est vide, et il ne tombe qu'une fois.
    expect(glass.isHole(440, 350)).toBe(true);
    expect(glass.takeLoose()).toEqual([]);
  });

  it('garde la plus grande moitié d’un écran scié de haut en bas', () => {
    const glass = grid();
    cut(glass, [{ x: 400, y: 0 }, { x: 380, y: 799 }]);
    const [piece] = glass.takeLoose();
    expect(Math.max(...piece.outline.map(({ x }) => x))).toBeLessThan(410);
    expect(glass.isHole(100, 100)).toBe(true);
    expect(glass.isHole(900, 100)).toBe(false);
  });

  it('un morceau troué garde son contour de dehors', () => {
    const glass = grid();
    glass.disc({ x: 300, y: 300 }, 30);
    cut(glass, [{ x: 200, y: 200 }, { x: 400, y: 200 }, { x: 400, y: 400 }, { x: 200, y: 400 }, { x: 200, y: 200 }]);
    const [piece] = glass.takeLoose();
    expect(spread(piece.outline.map(({ x }) => x))).toBeGreaterThan(180);
  });

  it('deux carreaux qui ne se touchent que par un coin ne tiennent pas ensemble', () => {
    const glass = new Grid(CELL * 6, CELL * 6);
    glass.cells.fill(1);
    [0, 1, 6, 7, 14, 15].forEach((at) => (glass.cells[at] = 0));
    const pieces = glass.takeLoose();
    expect(pieces).toHaveLength(1);
    expect(pieces[0].outline.length).toBeGreaterThanOrEqual(4);
  });

  it('se répare à l’éponge', () => {
    const glass = grid();
    glass.disc({ x: 300, y: 300 }, 20);
    expect(glass.broken).toBeGreaterThan(0);
    glass.disc({ x: 300, y: 300 }, 40, 0);
    expect(glass.broken).toBe(0);
  });
});
