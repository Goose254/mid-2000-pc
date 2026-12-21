import { describe, expect, it } from 'vitest';
import { arrangeInOrder, layoutIcons, moveIcons, neighbourIcon, readingOrder } from '../iconGrid';

const bounds = { cols: 4, rows: 3 };
const cell = (col: number, row: number) => ({ col, row });

describe('grille des icônes du bureau', () => {
  it('remplit la grille colonne par colonne', () => {
    expect(arrangeInOrder(['a', 'b', 'c', 'd'], bounds)).toEqual({
      a: cell(0, 0),
      b: cell(0, 1),
      c: cell(0, 2),
      d: cell(1, 0),
    });
  });

  it("place une nouvelle icône dans une case libre sans déplacer les autres", () => {
    const layout = layoutIcons(['new', 'a', 'b'], { a: cell(0, 0), b: cell(0, 2) }, bounds);
    expect(layout).toEqual({ a: cell(0, 0), b: cell(0, 2), new: cell(0, 1) });
  });

  it("ramène dans la grille les icônes d'un écran plus grand, sans superposition", () => {
    const layout = layoutIcons(['a', 'b'], { a: cell(9, 9), b: cell(12, 9) }, bounds);
    expect(layout.a).toEqual(cell(3, 2));
    expect(layout.b).not.toEqual(layout.a);
  });

  it('échange deux icônes quand on en pose une sur une autre', () => {
    const layout = moveIcons({ a: cell(0, 0), b: cell(1, 1) }, ['a'], cell(1, 1), bounds);
    expect(layout).toEqual({ a: cell(1, 1), b: cell(0, 0) });
  });

  it('déplace un groupe sans recouvrir les autres icônes', () => {
    const layout = moveIcons({ a: cell(0, 0), b: cell(0, 1), c: cell(1, 0) }, ['a', 'b'], cell(1, 0), bounds);
    expect(layout.c).toEqual(cell(1, 0));
    expect(layout.b).toEqual(cell(1, 1));
    expect(new Set(Object.values(layout).map((c) => `${c.col}:${c.row}`)).size).toBe(3);
  });

  it('trouve la voisine dans la direction de la flèche', () => {
    const layout = { a: cell(0, 0), b: cell(0, 2), c: cell(2, 0) };
    expect(neighbourIcon('a', 'ArrowDown', layout)).toBe('b');
    expect(neighbourIcon('a', 'ArrowRight', layout)).toBe('c');
    expect(neighbourIcon('a', 'ArrowUp', layout)).toBeNull();
    expect(readingOrder(['c', 'b', 'a'], layout)).toEqual(['a', 'b', 'c']);
  });
});
