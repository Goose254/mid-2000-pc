import { describe, expect, it } from 'vitest';
import { COMPOSITIONS, frequencyOf, parsePart } from '../score';
import { SAMPLE_RATE, scoreLength, synthesize } from '../render';

describe('partitions', () => {
  it('traduit les notes en fréquences', () => {
    expect(frequencyOf('A4')).toBeCloseTo(440);
    expect(frequencyOf('C4')).toBeCloseTo(261.63, 1);
    expect(frequencyOf('Bb3')).toBeCloseTo(frequencyOf('A#3'));
    expect(() => frequencyOf('H2')).toThrow();
  });

  it('enchaîne notes, silences et accords', () => {
    const notes = parsePart('A4:2 - | C4+E4', { instrument: 'piano', unit: 0.5, gain: 1 });
    expect(notes.map(({ at, length }) => [at, length])).toEqual([[0, 1], [1.5, 0.5], [1.5, 0.5]]);
  });

  it.each(Object.entries(COMPOSITIONS))('%s se lit et dure de trente secondes à une minute et demie', (_, { notes }) => {
    const length = scoreLength(notes());
    expect(length).toBeGreaterThan(30);
    expect(length).toBeLessThan(90);
  });

  it.each(Object.entries(COMPOSITIONS))('%s se synthétise sans saturer ni se taire', async (_, { notes }) => {
    const [left, right] = await synthesize(notes());
    const loudness = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, sample) => sum + sample ** 2, 0) / samples.length);
    expect(left.every((sample) => Math.abs(sample) <= 0.86)).toBe(true);
    // Chaque tranche de cinq secondes s'entend, sauf la fin où le son s'éteint.
    for (let start = 0; start + 10 * SAMPLE_RATE < left.length; start += 5 * SAMPLE_RATE) {
      expect(loudness(right.slice(start, start + 5 * SAMPLE_RATE))).toBeGreaterThan(0.01);
    }
    expect(loudness(left.slice(-800))).toBeLessThan(0.02);
    // Synthétiser un morceau entier dépasse les 5 s par défaut sur une machine chargée.
  }, 30_000);

  it('garde la main gauche de la Lettre à Élise en mesure', () => {
    // La dernière basse et la dernière note du chant tombent sur la même mesure.
    const notes = COMPOSITIONS.elise.notes();
    const last = Math.max(...notes.filter(({ frequency }) => frequency > 400).map(({ at }) => at));
    const lowest = Math.max(...notes.filter(({ frequency }) => frequency < 115).map(({ at }) => at));
    expect(lowest - last).toBeCloseTo(0.6);
  });
});
