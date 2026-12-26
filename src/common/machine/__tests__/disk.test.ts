import { describe, expect, it } from 'vitest';
import { DiskHead, HeadMove, idleWait, programSeconds, readSeconds, shortBurst } from '../disk';
import { seeded } from './seeded';

/** Fait tourner la tête comme la page : un quart de seconde à la fois. */
const listenTo = (head: DiskHead, seconds: number, effort = 0, profile: 'own' | 'worn' = 'own'): HeadMove[] => {
  const moves: HeadMove[] = [];
  for (let now = 0; now < seconds; now += 0.25) moves.push(...head.moves(now, now + 0.7, profile, effort));
  return moves;
};
const lastOf = (moves: HeadMove[]): number => moves[moves.length - 1].at;

describe('tête du disque', () => {
  it('ne bouge pas si on ne lui demande rien', () => {
    expect(listenTo(new DiskHead(seeded(1)), 10)).toEqual([]);
  });

  it('gratte aussi longtemps que le travail est lourd, puis se tait', () => {
    const lengths = [0.3, 1, 3].map((seconds) => {
      const head = new DiskHead(seeded(2));
      head.ask(0, seconds);
      return lastOf(listenTo(head, 12));
    });
    expect(lengths[0]).toBeLessThan(0.3);
    expect(lengths[1]).toBeGreaterThan(lengths[0]);
    expect(lengths[2]).toBeGreaterThan(1.8);
    expect(lengths[2]).toBeLessThan(3);
  });

  it('ajoute les travaux à la file, sans dette sans fin', () => {
    const head = new DiskHead(seeded(3));
    for (let count = 0; count < 500; count += 1) head.ask(0, 1);
    expect(lastOf(listenTo(head, 60))).toBeLessThan(9);
  });

  it('avance dans l’ordre, sans mouvement en double d’un appel à l’autre', () => {
    const moves = listenTo(new DiskHead(seeded(4)), 30, 0.8);
    for (let index = 1; index < moves.length; index += 1) expect(moves[index].at).toBeGreaterThan(moves[index - 1].at);
    for (const { stroke, level } of moves) {
      expect(stroke).toBeGreaterThanOrEqual(0);
      expect(stroke).toBeLessThanOrEqual(1);
      expect(level).toBeGreaterThan(0);
      expect(level).toBeLessThanOrEqual(1);
    }
  });

  it('ne tourne jamais en boucle : aucun rythme ne revient', () => {
    const moves = listenTo(new DiskHead(seeded(5)), 60, 0.9);
    // L'activité par dixième de seconde, comparée à elle-même décalée.
    const activity = Array.from({ length: 600 }, () => 0);
    moves.forEach(({ at, level }) => (activity[Math.min(599, Math.floor(at * 10))] += level));
    const mean = activity.reduce((sum, value) => sum + value, 0) / activity.length;
    const centered = activity.map((value) => value - mean);
    const energy = centered.reduce((sum, value) => sum + value * value, 0);
    for (let shift = 10; shift < 300; shift += 1) {
      const echo = centered.slice(shift).reduce((sum, value, index) => sum + value * centered[index], 0) / energy;
      expect(echo, `${shift / 10} s`).toBeLessThan(0.35);
    }
  });

  it('se repose davantage quand le travail est léger', () => {
    const count = (effort: number) => listenTo(new DiskHead(seeded(6)), 60, effort).length;
    expect(count(1)).toBeGreaterThan(count(0.4) * 1.5);
  });

  it('traîne et se relit sur une machine fatiguée', () => {
    const run = (profile: 'own' | 'worn') => {
      const head = new DiskHead(seeded(7));
      head.ask(0, 3, profile);
      return lastOf(listenTo(head, 20, 0, profile));
    };
    expect(run('worn')).toBeGreaterThan(run('own') * 1.4);
  });

  it('s’arrête avec la machine', () => {
    const head = new DiskHead(seeded(8));
    head.ask(0, 5);
    head.moves(0, 0.7);
    head.rest();
    expect(head.moves(0.7, 3)).toEqual([]);
    expect(head.isBusy(0.7)).toBe(false);
  });

  it('sait faire un grattement isolé, qui finit', () => {
    const moves = shortBurst(5, 0.4, 'own', seeded(9));
    expect(moves[0].at).toBe(5);
    expect(lastOf(moves)).toBeLessThan(5.4);
  });
});

describe('poids des travaux', () => {
  it('un gros fichier se lit plus longtemps, jusqu’à une limite', () => {
    expect(readSeconds(0)).toBeLessThan(readSeconds(500_000));
    expect(readSeconds(1e12)).toBeLessThan(2);
  });

  it('un programme pèse toujours pareil, et presque rien une fois en mémoire', () => {
    expect(programSeconds('mspaint.exe', false)).toBe(programSeconds('mspaint.exe', false));
    expect(programSeconds('mspaint.exe', false)).not.toBe(programSeconds('wordpad.exe', false));
    for (const id of ['a', 'explorer.exe', 'iexplore.exe']) {
      expect(programSeconds(id, false)).toBeGreaterThan(0.6);
      expect(programSeconds(id, false)).toBeLessThan(2.3);
      expect(programSeconds(id, true)).toBeLessThan(0.35);
    }
  });

  it('Windows ne touche pas au disque plus de quelques fois par minute sans raison', () => {
    expect(idleWait(() => 0)).toBeGreaterThanOrEqual(20);
  });
});
