import { describe, expect, it } from 'vitest';
import { breakLabel } from '../breakLabel';

/** Chaque caractère fait 6 pixels. */
const measure = (text: string) => text.length * 6;
const lines = (label: string, width: number, maxLines = 2) => breakLabel(label, width, maxLines, measure).map(({ text }) => text);

describe('breakLabel', () => {
  it('garde un nom court sur une ligne', () => {
    expect(breakLabel('Corbeille', 60, 2, measure)).toEqual([{ text: 'Corbeille', width: 54 }]);
  });

  it('coupe aux espaces, et le texte se relit entier', () => {
    expect(lines('Poste de travail', 60)).toEqual(['Poste de ', 'travail']);
    expect(lines('Internet Explorer', 60).join('')).toBe('Internet Explorer');
  });

  it('coupe un mot trop long', () => {
    expect(lines('anticonstitutionnel', 60)).toEqual(['anticonsti', 'tutionnel']);
  });

  it('met des points de suspension après la dernière ligne permise', () => {
    expect(lines('un nom de fichier vraiment très long', 60)).toEqual(['un nom de ', 'fichier...']);
    expect(lines('un nom de fichier vraiment très long', 60, Infinity)).toHaveLength(4);
  });
});
