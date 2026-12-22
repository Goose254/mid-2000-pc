import { createElement, Fragment } from 'react';
import { describe, expect, it } from 'vitest';
import { findTyped, moveByKey, readOptions } from '../options';

const named = (...labels: string[]) => labels.map((label) => ({ value: label, label, depth: 0 }));

describe('readOptions', () => {
  it('lit les fragments, les textes en morceaux et les attributs', () => {
    const options = readOptions([
      createElement('option', { key: 'a', value: 5 }, 5, ' minutes'),
      createElement(
        Fragment,
        { key: 'b' },
        createElement('option', { 'data-icon': 'icone.png', 'data-depth': 2 } as object, 'Bureau')
      ),
      false,
    ]);
    expect(options).toEqual([
      { value: '5', label: '5 minutes', icon: undefined, swatch: undefined, depth: 0 },
      { value: 'Bureau', label: 'Bureau', icon: 'icone.png', swatch: undefined, depth: 2 },
    ]);
  });
});

describe('findTyped', () => {
  const options = named('Arial', 'Élégant', 'Comic', 'Courier', 'Cambria');

  it('ignore accents et majuscules', () => {
    expect(findTyped(options, 'el', 0)).toBe(1);
  });

  it("passe d'une option à la suivante avec la même lettre", () => {
    expect(findTyped(options, 'c', 0)).toBe(2);
    expect(findTyped(options, 'cc', 2)).toBe(3);
    expect(findTyped(options, 'c', 4)).toBe(2);
  });

  it('précise la recherche avec plusieurs lettres', () => {
    expect(findTyped(options, 'cou', 2)).toBe(3);
  });

  it('répond -1 quand rien ne convient', () => {
    expect(findTyped(options, 'z', 0)).toBe(-1);
  });
});

describe('moveByKey', () => {
  it("s'arrête aux deux bouts de la liste", () => {
    expect(moveByKey('ArrowDown', 4, 5, 3)).toBe(4);
    expect(moveByKey('ArrowUp', 0, 5, 3)).toBe(0);
    expect(moveByKey('PageDown', 1, 5, 3)).toBe(4);
    expect(moveByKey('End', 0, 5, 3)).toBe(4);
  });

  it('laisse passer les autres touches', () => {
    expect(moveByKey('Tab', 0, 5, 3)).toBeNull();
  });
});
