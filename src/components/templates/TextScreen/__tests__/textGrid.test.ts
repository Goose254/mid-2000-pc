import { describe, expect, it } from 'vitest';
import { breakLines, COLUMNS, ROWS, TextGrid, wrapText } from '../textGrid';

describe('écran de texte', () => {
  it('coupe aux espaces et aligne la suite d’un point', () => {
    expect(wrapText('  • un deux trois', 11)).toEqual(['  • un deux', '    trois']);
    expect(wrapText('un\n\ndeux', 10)).toEqual(['un', '', 'deux']);
  });

  it('coupe au bord comme une console', () => {
    expect(breakLines('a'.repeat(81)).map(({ length }) => length)).toEqual([80, 1]);
    expect(breakLines('a\n\nb')).toEqual(['a', '', 'b']);
  });

  it('regroupe les caractères de même couleur, et ignore ce qui sort de l’écran', () => {
    const rows = new TextGrid().put(78, 0, 'abcd', 'white').put(0, ROWS, 'x').rows();
    expect(rows).toHaveLength(ROWS);
    expect(rows[0]).toEqual([{ text: ' '.repeat(COLUMNS - 2), style: 'grey', key: undefined }, { text: 'ab', style: 'white', key: undefined }]);
  });
});
