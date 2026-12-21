import { describe, expect, it } from 'vitest';
import { findByPrefix, ItemBox, neighbourBox } from '../contentNavigation';

/** Grille de 3 colonnes : a b c / d e f / g. */
const grid: ItemBox[] = 'abcdefg'.split('').map((key, index) => ({
  key,
  left: (index % 3) * 100,
  top: Math.floor(index / 3) * 50,
  width: 90,
  height: 40,
}));

describe('neighbourBox', () => {
  it('suit les rangées et les colonnes affichées', () => {
    expect(neighbourBox(grid, 'a', 'ArrowRight')).toBe('b');
    expect(neighbourBox(grid, 'b', 'ArrowDown')).toBe('e');
    expect(neighbourBox(grid, 'e', 'ArrowLeft')).toBe('d');
    expect(neighbourBox(grid, 'f', 'ArrowUp')).toBe('c');
  });

  it('descend sur la dernière rangée incomplète', () => {
    expect(neighbourBox(grid, 'f', 'ArrowDown')).toBe('g');
  });

  it("s'arrête aux bords", () => {
    expect(neighbourBox(grid, 'c', 'ArrowRight')).toBeNull();
    expect(neighbourBox(grid, 'a', 'ArrowUp')).toBeNull();
    expect(neighbourBox(grid, 'inconnu', 'ArrowUp')).toBeNull();
  });
});

describe('findByPrefix', () => {
  const labels = ['Bureau', 'Mes documents', 'Mes images', 'Musique', 'WINDOWS'];

  it('cherche sans tenir compte de la casse', () => {
    expect(findByPrefix(labels, 'w', 0)).toBe(4);
  });

  it('précise le mot tapé sans quitter un élément qui convient', () => {
    expect(findByPrefix(labels, 'mes i', 1)).toBe(2);
    expect(findByPrefix(labels, 'mes', 1)).toBe(1);
  });

  it('passe au suivant quand la même lettre est répétée, et boucle', () => {
    expect(findByPrefix(labels, 'm', 1)).toBe(2);
    expect(findByPrefix(labels, 'mm', 3)).toBe(1);
  });

  it('retourne -1 sans résultat', () => {
    expect(findByPrefix(labels, 'z', 0)).toBe(-1);
    expect(findByPrefix([], 'a', -1)).toBe(-1);
  });
});
