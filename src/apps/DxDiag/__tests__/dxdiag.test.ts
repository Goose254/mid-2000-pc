import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { bounce, visibleFaces } from '../cube';
import { parseMidi } from '../midi';
import { type Section, toText, toXml } from '../report';
import { isAccelerated, isValidRefresh } from '../settings';
import { quantize } from '../tests';

const SECTIONS: Section[] = [
  { title: 'System Information', tag: 'SystemInformation', items: [[['Memory', '2048MB RAM'], ['Machine name', 'PC <1>']]] },
  { title: 'Sound Devices', tag: 'SoundDevices', items: [] },
];

describe('rapport', () => {
  it('aligne les étiquettes à droite et garde une section vide', () => {
    expect(toText(SECTIONS).split('\r\n')).toEqual([
      '------------------', 'System Information', '------------------',
      '      Memory: 2048MB RAM', 'Machine name: PC <1>', '',
      '-------------', 'Sound Devices', '-------------', '', '',
    ]);
  });

  it('aligne les lignes suivantes d\'une remarque', () => {
    expect(toText([{ title: 'N', tag: 'N', items: [[['Tab', 'un\ndeux']]] }])).toContain('Tab: un\r\n     deux');
  });

  it('écrit un XML aux noms valides, caractères spéciaux protégés', () => {
    const xml = toXml(SECTIONS);
    expect(xml).toContain('<Machinename>PC &lt;1&gt;</Machinename>');
    expect(xml).toContain('<SoundDevices>');
  });
});

describe('réglages', () => {
  it('prive Direct3D et AGP d\'accélération sans DirectDraw', () => {
    expect(isAccelerated('direct3d', ['draw'])).toBe(false);
    expect(isAccelerated('music', ['draw'])).toBe(true);
    expect(isAccelerated('agp', ['direct3d'])).toBe(true);
  });

  it('n\'accepte une fréquence que de 40 à 120', () => {
    expect(['39', '40', '120', '121', '', '60,5'].map(isValidRefresh)).toEqual([false, true, true, false, false, false]);
  });
});

describe('tests', () => {
  it('montre au plus trois faces du cube, celle de face à l\'endroit', () => {
    expect(visibleFaces(0, 0)).toHaveLength(1);
    expect(visibleFaces(0.7, 0.5)).toHaveLength(3);
    const [x, y] = visibleFaces(0, 0)[0].at(0, 0);
    expect(x).toBeLessThan(0);
    expect(y).toBeLessThan(0);
  });

  it('fait rebondir la boîte sans la laisser sortir', () => {
    expect([0, 30, 100, 130, 200].map((distance) => bounce(distance, 100))).toEqual([0, 30, 100, 70, 0]);
  });

  it('réduit un son à huit bits', () => {
    expect(quantize(new Float32Array([0.001, 0.5]), 8)[0]).toBe(0);
    expect(quantize(new Float32Array([0.001, 0.5]), 8)[1]).toBe(0.5);
  });

  it('lit la musique de test du CD', () => {
    const notes = parseMidi(new Uint8Array(readFileSync('src/assets/dxdiag/test.mid')));
    expect(notes.length).toBeGreaterThan(1500);
    // Dernière note éteinte ; la mesure finale est un silence.
    expect(Math.max(...notes.map(({ at, length }) => at + length))).toBeCloseTo(84.5, 0);
    expect(notes.every(({ length, gain }) => length > 0 && gain > 0)).toBe(true);
    expect(parseMidi(new Uint8Array(readFileSync('src/assets/dxdiag/test.mid')), 10).every(({ at }) => at < 10)).toBe(true);
  });
});
