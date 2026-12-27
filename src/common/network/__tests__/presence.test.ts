import { afterEach, describe, expect, it, vi } from 'vitest';

import { currentMachine, setMachine } from '../machine';
import { settle } from '../presence';

/** Réponses aux demandes de verrou, dans l'ordre : accordé, pris, ou refusé par le navigateur. */
const locks = (answers: ('granted' | 'taken' | 'refused')[]) => {
  const request = (_name: string, _options: object, callback: (lock: object | null) => unknown) => {
    const answer = answers.shift();
    if (answer === 'refused') return Promise.reject(new DOMException('', 'SecurityError'));
    callback(answer === 'granted' ? {} : null);
    return Promise.resolve();
  };
  const location = { search: '', pathname: '/', href: 'http://pc/' };
  vi.stubGlobal('navigator', { locks: { request } });
  vi.stubGlobal('window', { localStorage: { getItem: () => null, removeItem: () => undefined }, location, history: { replaceState: vi.fn() } });
  Object.assign(window, { parent: window });
};

afterEach(() => {
  setMachine('bureau');
  vi.unstubAllGlobals();
});

describe('ordinateur que devient une page', () => {
  it('reste celui du bureau quand la page rechargée tarde à le rendre', async () => {
    locks(['taken', 'taken', 'granted']);
    expect(await settle()).toBe(true);
    expect(currentMachine()).toBe('bureau');
  });

  it('devient SALON quand une autre page garde celui du bureau', async () => {
    locks([...Array<'taken'>(11).fill('taken'), 'granted']);
    expect(await settle()).toBe(true);
    expect(currentMachine()).toBe('salon');
  });

  it('laisse la place quand le navigateur refuse les verrous', async () => {
    locks(Array<'refused'>(60).fill('refused'));
    expect(await settle()).toBe(false);
  });
});
