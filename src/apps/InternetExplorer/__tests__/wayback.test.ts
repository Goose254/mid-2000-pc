import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setSystemTime } from '@/common/utils/systemClock';
import { findCopy, isOldAddress, nearestCopy, oldAddress, webDate } from '../wayback';

const NOW = new Date(2026, 11, 25, 16, 50, 0);

const answer = (closest?: { timestamp: string; status?: string }, error?: { code: string }) => ({
  json: async () => ({ archived_snapshots: closest ? { closest: { available: true, status: '200', ...closest } } : {}, error }),
});
/** Ce que l'archive répond, et ce qu'on lui a demandé. */
const archive = (...answers: unknown[]) => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url);
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  return asked;
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  setSystemTime(NOW.getTime());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('vraies adresses', () => {
  it('sont celles d’un domaine d’ailleurs, en http', () => {
    for (const url of ['http://www.google.fr/', 'http://lemonde.fr', 'http://perso.wanadoo.fr:80/kevin/index.htm?a=1#bas']) expect(isOldAddress(url), url).toBe(true);
    // Le Web de la simulation, celui d'aujourd'hui, le réseau local, et une adresse qui porte un mot de passe.
    for (const url of ['http://www.toile2000.pc/', 'https://github.com/', 'http://192.168.1.1/', 'http://salon/', 'http://moi:secret@www.free.fr/', 'file:///C:/']) expect(isOldAddress(url), url).toBe(false);
  });

  it('tapées en https, s’écrivent comme alors', () => {
    expect(oldAddress('https://www.lemonde.fr/une')).toBe('http://www.lemonde.fr/une');
    expect(oldAddress('https://www.toile2000.pc/')).toBe('https://www.toile2000.pc/');
  });
});

describe('jour montré', () => {
  it('est le même en 2005, tant que l’horloge du PC est à l’heure', () => {
    expect(webDate()).toEqual(new Date(2005, 11, 25, 16, 50, 0));
  });

  it('suit l’horloge du PC réglée sur une autre année', () => {
    setSystemTime(new Date(1999, 6, 14, 8, 0, 0).getTime());
    expect(webDate()).toEqual(new Date(1999, 6, 14, 8, 0, 0));
  });
});

describe('copie', () => {
  it('est la plus proche de ce jour, et ne se redemande pas', async () => {
    const asked = archive(answer({ timestamp: '20051226045311' }));
    const found = await findCopy('http://www.google.fr/#haut');
    expect(asked).toEqual(['https://archive.org/wayback/available?url=http%3A%2F%2Fwww.google.fr%2F&timestamp=20051225165000']);
    expect(found).toEqual({ kind: 'archived', copy: { src: 'https://web.archive.org/web/20051226045311if_/http://www.google.fr/#haut', time: Date.UTC(2005, 11, 26, 4, 53, 11) } });
    expect(await findCopy('http://www.google.fr/#haut')).toEqual(found);
    expect(asked).toHaveLength(1);
  });

  it('trop tardive, dit que le site n’existait pas encore', async () => {
    archive(answer({ timestamp: '20080514210148' }));
    expect(await findCopy('http://github.com/')).toMatchObject({ kind: 'unreachable', absence: { kind: 'unborn', copy: { time: Date.UTC(2008, 4, 14, 21, 1, 48) } } });
  });

  it('absente ou en erreur, ne s’affiche pas', async () => {
    archive(answer(), answer({ timestamp: '20051226045311', status: '404' }));
    expect(await findCopy('http://inconnu.example.com/')).toEqual({ kind: 'unreachable', absence: { kind: 'unknown' } });
    expect(await findCopy('http://perdu.example.com/')).toEqual({ kind: 'unreachable', absence: { kind: 'unknown' } });
  });

  it('se montre sans sa date quand l’archive est débordée, et se redemande la fois d’après', async () => {
    const asked = archive(answer(undefined, { code: 'timeout' }), new Error('coupure'));
    expect(nearestCopy('http://www.lemonde.fr/')).toEqual({ src: 'https://web.archive.org/web/20051225165000if_/http://www.lemonde.fr/', time: null });
    expect(await findCopy('http://www.lemonde.fr/')).toEqual({ kind: 'archived', copy: nearestCopy('http://www.lemonde.fr/') });
    expect(await findCopy('http://www.lemonde.fr/')).toEqual({ kind: 'unreachable', absence: { kind: 'silent' } });
    expect(asked).toHaveLength(2);
  });
});
