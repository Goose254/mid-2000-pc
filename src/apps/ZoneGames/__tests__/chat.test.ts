import { describe, expect, it } from 'vitest';
import fr from '../i18n/fr.json';
import { phrasesOf, reactTo, replyTo } from '../chat';

describe('conversation', () => {
  it('chaque phrase de la liste a son texte', () => {
    for (const phrase of [...phrasesOf('spades'), ...phrasesOf('backgammon')]) expect(fr.phrase).toHaveProperty(phrase);
  });

  it('répond poliment, ou se tait', () => {
    expect(replyTo('hello', () => 0)).toBe('hello');
    expect(replyTo('thanks', () => 0)).toBe('welcome');
    expect(replyTo('hello', () => 0.95)).toBeNull();
    expect(replyTo('zone', () => 0)).toBeNull();
    expect(reactTo('waiting', () => 0)).toBe('yourTurn');
  });
});
