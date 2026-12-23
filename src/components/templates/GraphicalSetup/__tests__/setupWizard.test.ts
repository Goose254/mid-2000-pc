import { describe, expect, it } from 'vitest';
import { isComputerName, spreadKey, suggestedName } from '../setupAnswers';

const EMPTY = ['', '', '', '', ''];

describe('réponses de l’installation graphique', () => {
  it('répartit une clé collée dans ses cinq groupes', () => {
    expect(spreadKey(EMPTY, 0, 'abcde-12345-fghij-67890-klmno')).toEqual(['ABCDE', '12345', 'FGHIJ', '67890', 'KLMNO']);
    expect(spreadKey(EMPTY, 1, 'ab c')).toEqual(['', 'ABC', '', '', '']);
    expect(spreadKey(EMPTY, 4, 'ABCDEFG')).toEqual(['', '', '', '', 'ABCDE']);
  });

  it('propose un nom d’ordinateur tiré de celui du propriétaire', () => {
    expect(suggestedName('Éloïse Dupont', () => 0)).toBe('ELOISEDU-000000');
    expect(suggestedName('…', () => 0)).toBe('PC-000000');
  });

  it('refuse un nom d’ordinateur que Windows refuserait', () => {
    expect(isComputerName('MAISON-1')).toBe(true);
    for (const name of ['', 'MA MAISON', '12345', 'A'.repeat(16), 'PC!']) expect(isComputerName(name)).toBe(false);
  });
});
