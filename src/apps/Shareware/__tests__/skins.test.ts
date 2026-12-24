import { describe, expect, it } from 'vitest';

import { AUDIO_EXTENSIONS } from '@/common/fs';
import { eachDot, widthOf } from '../skins/dots';
import { handwrite } from '../skins/handwriting';
import { LOOK_IDS, LOOK_SIZES, soundFilters } from '../skins/look';
import { Drum, RADIUS } from '../skins/looks/drum';
import { FULL, HUB, radiusAt, secondsFor, tapePath, turnsAt } from '../skins/looks/reels';
import { ANSWER_ROW, INPUT_ROW, pageOf, PER_SHEET, View } from '../skins/looks/service';
import { COLUMNS, enlarge, ROWS } from '../skins/looks/videotex';
import { followers, pushed, snap } from '../skins/magnets';
import { fromDecibels, BANDS, MAX_GAIN, PRESET_IDS, PRESETS } from '../skins/rooms';
import { middle, SIDE_SIZE, sidePlaces } from '../skins/size';
import { clock, marquee } from '../skins/text';
import en from '../texts/en.json';
import fr from '../texts/fr.json';

const TEXTS = [
  ['français', fr.skins],
  ['anglais', en.skins],
] as const;

describe('Les fenêtres aimantées', () => {
  const player = { x: 100, y: 100, width: 275, height: 116 };
  const list = { x: 100, y: 216, width: 275, height: 204 };
  const screen = { width: 1280, height: 770 };

  it('se collent au bord qui passe tout près, et pas plus loin', () => {
    expect(snap({ ...list, x: 107, y: 221 }, [player], screen)).toEqual({ x: 100, y: 216 });
    expect(snap({ ...list, x: 140, y: 260 }, [player], screen)).toEqual({ x: 140, y: 260 });
    expect(snap({ ...list, x: 8, y: 560 }, [], screen)).toEqual({ x: 0, y: 566 });
  });

  it('suivent le lecteur de proche en proche', () => {
    const equalizer = { ...list, x: 375 };
    const apart = { ...list, x: 800 };
    expect(followers(player, { list, equalizer, apart })).toEqual(['list', 'equalizer']);
    expect(followers(player, { apart })).toEqual([]);
  });

  it('s’écartent quand l’habillage grandit', () => {
    expect(pushed(list, player, { width: 420, height: 332 })).toEqual({ x: 100, y: 432 });
    expect(pushed({ ...list, x: 375, y: 100 }, player, { width: 420, height: 332 })).toEqual({ x: 520, y: 100 });
  });
});

describe('Les textes des afficheurs', () => {
  it('défilent sans fin, et restent en place quand ils tiennent', () => {
    expect(marquee('Zicamp', 10, 7)).toBe('Zicamp');
    const steps = Array.from({ length: 40 }, (_, step) => marquee('Une marmotte siffle', 8, step, ' - '));
    expect(new Set(steps.map((text) => text.length))).toEqual(new Set([8]));
    expect(steps[0]).toBe(steps[22]);
    expect([clock(0), clock(67.9), clock(-3), clock(600)]).toEqual(['0:00', '1:07', '0:00', '10:00']);
  });

  it('ont une lettre à points et une lettre à la main pour tout ce qu’ils écrivent', () => {
    const plain = (value: unknown): string => (typeof value === 'string' ? value : Object.values(value as object).map(plain).join(''));
    for (const [, texts] of TEXTS) {
      const letters = new Set([...plain([texts.minitel, texts.washer, texts.car, texts.short, texts.volumeNow, texts.missing])].filter((letter) => /\S/.test(letter) && !/[{}|]/.test(letter)));
      const blank = [...letters].filter((letter) => {
        let dots = 0;
        eachDot(letter, () => (dots += 1));
        return dots === 0;
      });
      expect(blank.filter((letter) => letter !== '€')).toEqual([]);
      const written = `${texts.tape.sophie}${texts.minitel.note}Mid-2000 PC - Lettre à Élise (n° 1)`;
      expect([...written].filter((letter) => /\S/.test(letter) && handwrite(letter).strokes.length === 0)).toEqual([]);
    }
  });

  it('tiennent sur la ligne : une lettre fait six points de large', () => {
    expect(widthOf('ZICAMP')).toBe(35);
    const rows: number[] = [];
    eachDot('gjpqy', (_, y) => rows.push(y));
    expect([Math.min(...rows), Math.max(...rows)]).toEqual([0, 8]);
  });
});

describe('L’écriture de la cassette', () => {
  it('avance de gauche à droite, avec un point rond sur les i de Sophie', () => {
    const [plain, ringed] = [handwrite('Sophie'), handwrite('Sophie', true)];
    expect(plain.width).toBeGreaterThan(handwrite('Soph').width);
    expect(ringed.strokes).toHaveLength(plain.strokes.length);
    expect(ringed.strokes.reduce((sum, { length }) => sum + length, 0)).toBeGreaterThan(plain.strokes.reduce((sum, { length }) => sum + length, 0) + 5);
  });

  it('pose les accents, sans doubler le point du « î »', () => {
    expect(handwrite('é').strokes).toHaveLength(handwrite('e').strokes.length + 1);
    expect(handwrite('î').strokes).toHaveLength(handwrite('i').strokes.length);
    for (const { d } of handwrite('Où ça, là-bas ? « Œuf » à 0,34 €').strokes) expect(d).toMatch(/^M-?[\d.]+ -?[\d.]+[Ch]/);
  });
});

describe('La cassette', () => {
  it('garde la même longueur de bande sur ses deux bobines', () => {
    const tape = (radius: number) => radius ** 2 - HUB ** 2;
    expect(radiusAt(0)).toBe(HUB);
    expect(radiusAt(1)).toBeCloseTo(FULL);
    for (const share of [0.1, 0.35, 0.5, 0.8]) expect(tape(radiusAt(share)) + tape(radiusAt(1 - share))).toBeCloseTo(tape(FULL));
  });

  it('avance du même temps, que la bobine tourne seule ou au crayon', () => {
    // Un petit bout de bande, au milieu d'un morceau de 45 secondes.
    const [from, to] = [0.5, 0.502];
    const degrees = turnsAt(to, 45) - turnsAt(from, 45);
    expect(secondsFor(degrees, radiusAt(0.501))).toBeCloseTo((to - from) * 45, 2);
  });

  it('tend sa bande d’une bobine à l’autre, sans jamais perdre le fil', () => {
    for (const share of [0, 0.5, 1]) expect(tapePath(radiusAt(1 - share), radiusAt(share))).toMatch(/^M[\d.]+ [\d.]+L[\d.]+ [\d.]+A7 7 0 0 0 31 247H389A7 7 0 0 0 [\d.]+ [\d.]+L[\d.]+ [\d.]+$/);
  });
});

describe('Le Minitel', () => {
  const tracks = Array.from({ length: 21 }, (_, index) => ({ path: `C:\\${index}.mp3`, title: index % 2 ? 'Une chanson dont le titre ne finit pas, et même pas là' : 'Court', artist: 'Quelqu’un', album: '', duration: 61 + index }));
  const views: View[] = [{ name: 'home', sheet: 0 }, { name: 'home', sheet: 2 }, { name: 'track', index: 0 }, { name: 'track', index: 1 }, { name: 'guide' }, { name: 'dial' }, { name: 'end', minutes: 3.2 }];
  const translate = (texts: (typeof TEXTS)[number][1]) => (key: string, values: Record<string, unknown> = {}) =>
    Object.entries(values).reduce((text, [name, value]) => text.split(`{{${name}}}`).join(String(value)), (texts.minitel as unknown as Record<string, string>)[key.replace('minitel.', '')]);

  it.each(TEXTS)('écrit toutes ses pages dans l’écran, en %s', (_, texts) => {
    for (const view of views) {
      const { marks } = pageOf(view, tracks, translate(texts));
      expect(marks.length).toBeGreaterThan(10);
      for (const { row, column, isWide, isTall } of marks) {
        expect(row >= 1 && row + (isTall ? 2 : 1) <= ROWS).toBe(true);
        expect(column >= 0 && column + (isWide ? 2 : 1) <= COLUMNS).toBe(true);
        // Le service répond sur cette rangée : aucune page ne l'occupe.
        if (view.name !== 'end' && view.name !== 'dial') expect(row).not.toBe(ANSWER_ROW);
      }
      const typed = marks.filter(({ row }) => row === INPUT_ROW).map(({ column }) => column);
      if (view.name === 'home' || view.name === 'track' || view.name === 'guide') expect(Math.max(...typed)).toBeLessThan(COLUMNS - 14);
    }
  });

  it.each(TEXTS)('répond aux mots sur une seule ligne, en %s', (_, { minitel }) => {
    const { empty, noTrack, unknown, lastSheet, hello, noGratin } = minitel;
    const words = Object.values(minitel.words);
    for (const answer of [...words.map((entry) => entry.answer), empty, noTrack, unknown, lastSheet, hello, noGratin]) expect(answer.length).toBeLessThanOrEqual(38);
    for (const word of [...words.map((entry) => entry.word), minitel.marmotWord, minitel.gratinWord]) expect(word).toMatch(/^[A-Z0-9]+$/);
  });

  it('montre huit titres par page, et ses gros titres en pavés', () => {
    const numbers = (sheet: number) => pageOf({ name: 'home', sheet }, tracks, translate(fr.skins)).marks.filter(({ row, column }) => row >= 8 && row < 8 + PER_SHEET && column >= 2 && column <= 3).length;
    expect(numbers(0)).toBe(8);
    expect(numbers(2)).toBe(2 * 5);
    expect(enlarge('I', 7).map((line) => line.length)).toEqual(Array(14).fill(8));
  });
});

describe('Le lave-linge', () => {
  it('garde le linge dans le tambour, au lavage comme à l’essorage', () => {
    const drum = new Drum();
    const farthest = () => Math.max(...drum.garments.map(({ x, y }) => Math.hypot(x, y)));
    const wash = (seconds: number, speed: number, water: number) => {
      for (let time = 0; time < seconds; time += 1 / 60) {
        drum.step(1 / 60, { speed, water }, time % 0.5 < 0.05 ? 0.4 : 0);
        expect(farthest()).toBeLessThan(RADIUS);
      }
    };
    wash(6, 2.5, 0.36);
    // Il culbute : tout n'est ni en bas, ni collé à la paroi.
    expect(drum.garments.some(({ y }) => y < 30)).toBe(true);
    wash(6, 17, 0);
    expect(drum.garments.every(({ x, y, size }) => Math.hypot(x, y) > RADIUS - size * 2.4)).toBe(true);
    wash(5, 0, 0);
    expect(drum.garments.every(({ y }) => y > -10)).toBe(true);
  });
});

describe('Le son', () => {
  it('a dix bandes, et des pièces qui ne saturent pas', () => {
    expect(BANDS).toHaveLength(10);
    for (const id of PRESET_IDS) {
      expect(PRESETS[id].bands).toHaveLength(BANDS.length);
      expect(Math.max(...PRESETS[id].bands.map(Math.abs), Math.abs(PRESETS[id].preamp))).toBeLessThanOrEqual(MAX_GAIN);
    }
    expect(fromDecibels(0)).toBe(1);
    expect(fromDecibels(6)).toBeCloseTo(2, 1);
  });

  it('ouvre les fichiers que Windows sait lire', () => {
    expect(soundFilters((key) => key)).toEqual([{ label: 'audioFiles', extensions: [...AUDIO_EXTENSIONS] }, { label: 'allFiles' }]);
  });
});

describe('Les habillages', () => {
  it.each([
    [1280, 770],
    [1024, 738],
    [800, 570],
  ])('tiennent dans un écran de %i sur %i, avec la liste et l’égaliseur', (width, height) => {
    const area = { width, height };
    for (const id of LOOK_IDS) {
      for (const [, texts] of TEXTS) expect(texts.looks[id]).toBeTruthy();
      const { zoom, ...natural } = LOOK_SIZES[id];
      const scale = Math.min(zoom, width / natural.width, height / natural.height);
      const size = { width: Math.round(natural.width * scale), height: Math.round(natural.height * scale) };
      const main = { ...middle(size, 2, area), ...size };
      const sides = sidePlaces(main, 2, area).map((place) => ({ ...place, ...SIDE_SIZE }));
      for (const box of [main, ...sides]) expect([box.x, box.y, width - box.x - box.width, height - box.y - box.height].every((room) => room >= 0)).toBe(true);
      // Elles se touchent : elles suivront le lecteur.
      if (width >= 1024) expect(followers(main, { equalizer: sides[0], list: sides[1] })).toHaveLength(2);
    }
  });
});
