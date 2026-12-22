import { describe, expect, it } from 'vitest';
import { characterOf, KEY_GAP, KEY_WIDTH, LAYOUTS, Modifiers } from '../keyboard';

const NONE: Modifiers = { shift: false, caps: false, ctrl: false, alt: false, altGr: false };
const find = (layout: 'fr' | 'en', key: string) => LAYOUTS[layout].flat().find((other) => other.key === key)!;

describe('Clavier visuel', () => {
  it('donne la majuscule avec MAJ ou le verrouillage, pas avec les deux', () => {
    const a = find('fr', 'a');
    expect(characterOf(a, NONE)).toBe('a');
    expect(characterOf(a, { ...NONE, shift: true })).toBe('A');
    expect(characterOf(a, { ...NONE, caps: true })).toBe('A');
    expect(characterOf(a, { ...NONE, caps: true, shift: true })).toBe('a');
  });

  it('ne change pas les chiffres avec le verrouillage', () => {
    expect(characterOf(find('en', '2'), { ...NONE, caps: true })).toBe('2');
    expect(characterOf(find('en', '2'), { ...NONE, shift: true })).toBe('@');
  });

  it('connaît les caractères ALT GR du clavier français', () => {
    expect(characterOf(find('fr', 'à'), { ...NONE, altGr: true })).toBe('@');
    expect(characterOf(find('fr', 'é'), { ...NONE, altGr: true })).toBe('~');
    expect(characterOf(find('fr', 'a'), { ...NONE, altGr: true })).toBe('');
  });

  it('a des rangées de même largeur', () => {
    for (const layout of Object.values(LAYOUTS)) {
      const widths = layout.map((row) => row.reduce((sum, { width = KEY_WIDTH, gap = 0 }) => sum + width + gap + KEY_GAP, 0));
      expect(new Set(widths).size).toBe(1);
    }
  });
});
