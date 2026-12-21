import { describe, expect, it } from 'vitest';
import { caretPosition, findNext, lineStart, replaceAll } from '../textSearch';

const text = 'Un chat.\nLe Chat dort.\nchat';
const search = (options: Partial<Parameters<typeof findNext>[1]>, start: number, end = start) =>
  findNext(text, { query: 'chat', matchCase: false, direction: 'down', ...options }, start, end);

describe('recherche du Bloc-notes', () => {
  it('avance après la sélection et ne boucle pas', () => {
    expect(search({}, 0)).toBe(3);
    expect(search({}, 3, 7)).toBe(12);
    expect(search({ matchCase: true }, 3, 7)).toBe(23);
    expect(search({}, 23, 27)).toBe(-1);
  });

  it('remonte avant la sélection', () => {
    expect(search({ direction: 'up' }, 23, 27)).toBe(12);
    expect(search({ direction: 'up' }, 3, 7)).toBe(-1);
    expect(search({ direction: 'up' }, 0)).toBe(-1);
  });

  it('remplace tout, sans interpréter les caractères spéciaux', () => {
    expect(replaceAll('a.b a.b', '.', '$&', false)).toBe('a$&b a$&b');
    expect(replaceAll('Chat chat', 'chat', 'chien', true)).toBe('Chat chien');
    expect(replaceAll('texte', '', 'x', false)).toBe('texte');
  });

  it('convertit entre position et ligne', () => {
    expect(caretPosition(text, 0)).toEqual({ line: 1, column: 1 });
    expect(caretPosition(text, 12)).toEqual({ line: 2, column: 4 });
    expect(lineStart(text, 2)).toBe(9);
    expect(lineStart(text, 4)).toBeNull();
    expect(lineStart(text, NaN)).toBeNull();
  });
});
