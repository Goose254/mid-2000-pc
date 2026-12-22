import { describe, expect, it } from 'vitest';

import type { Contact } from '@/common/stores/contactsStore';
import { digitsOf, findCallee, formatDuration, isReachable, moveItem, outcomeOf, withRedial } from '../numbers';
import { KEYS, keyTone } from '../tones';

const KEVIN: Contact = { id: 'kevin', name: 'Kévin', address: '', homePhone: '01 23 45 67 89' };

describe('touches', () => {
  it('mêle les fréquences de la norme', () => {
    expect(keyTone('1').frequencies).toEqual([697, 1209]);
    expect(keyTone('5').frequencies).toEqual([770, 1336]);
    expect(keyTone('9').frequencies).toEqual([852, 1477]);
    expect(keyTone('*').frequencies).toEqual([941, 1209]);
    expect(keyTone('0').frequencies).toEqual([941, 1336]);
    expect(keyTone('#').frequencies).toEqual([941, 1477]);
    expect(new Set(KEYS.map((key) => keyTone(key).frequencies.join())).size).toBe(12);
  });
});

describe('numéros', () => {
  it('ignore la mise en forme et l’indicatif de la France', () => {
    for (const text of ['01 23 45 67 89', '01.23.45.67.89', '+33 1 23 45 67 89', '0033123456789']) expect(digitsOf(text)).toBe('0123456789');
    expect(findCallee('+33 1 23 45 67 89', [KEVIN])).toBe(KEVIN);
    expect(findCallee('', [{ ...KEVIN, homePhone: '' }])).toBeNull();
  });

  it('reconnaît un numéro complet', () => {
    expect(['0123456789', '3699', '1014'].every(isReachable)).toBe(true);
    expect(['', '15', '012345', '0023456789', 'abc'].some(isReachable)).toBe(false);
  });

  it('fait décrocher les contacts, et varie ailleurs', () => {
    expect(outcomeOf('0123456789', [KEVIN], 3)).toBe('answer');
    expect(outcomeOf('3699', [], 0)).toBe('answer');
    expect(outcomeOf('12', [KEVIN], 0)).toBe('unavailable');
    expect([outcomeOf('0140000000', [], 0), outcomeOf('0140000000', [], 1)].sort()).toEqual(['busy', 'noAnswer']);
  });

  it('écrit les durées', () => {
    expect([formatDuration(7.9), formatDuration(750)]).toEqual(['0:07', '12:30']);
  });
});

describe('listes', () => {
  it('rappelle le dernier numéro d’abord, sans doublon', () => {
    const list = ['1', '2', '1', '3'].reduce<{ address: string }[]>((all, address) => withRedial(all, { address }), []);
    expect(list.map(({ address }) => address)).toEqual(['3', '1', '2']);
  });

  it('déplace une entrée sans sortir de la liste', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], -1, 1)).toEqual(['a', 'b']);
  });
});
