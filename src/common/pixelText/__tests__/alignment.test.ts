import { describe, expect, it } from 'vitest';
import { align } from '../alignment';

/** Positions finales des lignes : le retrait déplace la première de sa moitié. */
const placed = (lines: number[], isCentered = false, ratio = 1): number[] => {
  const { shift, indent } = align(lines, isCentered, ratio);
  return lines.map((x, index) => x + shift + (index === 0 ? indent / 2 : 0));
};

describe('align', () => {
  it('ne touche pas un texte déjà sur un pixel', () => {
    expect(align([12], false, 1)).toEqual({ shift: 0, indent: 0 });
    expect(align([12.016], false, 1)).toEqual({ shift: 0, indent: 0 });
    expect(align([], true, 1)).toEqual({ shift: 0, indent: 0 });
  });

  it('va au pixel le plus proche, à gauche s’il hésite', () => {
    expect(placed([248.13])[0]).toBeCloseTo(248);
    expect(placed([355.91])[0]).toBeCloseTo(356);
    expect(placed([140.5])[0]).toBeCloseTo(140);
  });

  it('déplace toutes les lignes d’un texte aligné à gauche ensemble', () => {
    expect(align([10.25, 10.25, 10.25], false, 1)).toEqual({ shift: -0.25, indent: 0 });
  });

  it('rattrape seule la première de deux lignes centrées', () => {
    expect(placed([147.5, 140], true).every(Number.isInteger)).toBe(true);
    expect(placed([147, 140.5], true).every(Number.isInteger)).toBe(true);
    expect(placed([147.5, 140.5], true).every(Number.isInteger)).toBe(true);
  });

  it('suit la grille d’un écran à haute densité', () => {
    expect(align([10.5], false, 2)).toEqual({ shift: 0, indent: 0 });
    expect(placed([10.3], false, 2)[0]).toBeCloseTo(10.5);
  });
});
