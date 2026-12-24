import { describe, expect, it } from 'vitest';

import { compose } from '../demo/music';
import { BEAT, CHAR, columnOf, DRUMS, DURATION, fallAt, joinScroll, labelsAt, momentAt, PER_LINE, SCENES, scrollAt, SLAM, startOf, Words, wordsOf } from '../demo/script';
import { glide, hold, RATE, strike, Synth } from '../demo/synth';
import { pack } from '../../../../tools/shareware/packShaders';
import en from '../texts/en.json';
import fr from '../texts/fr.json';

const TEXTS: [string, Words][] = [
  ['français', fr.demo],
  ['anglais', en.demo],
];
/** Ce que la police DOS sait écrire, hors des lettres simples. */
const DRAWN = /^[ -~éèêëàâçùûîïôöÉÇ]*$/;

describe('Le déroulé de la Démo', () => {
  it('passe par chaque tableau, dans l’ordre, sans trou', () => {
    const seen: string[] = [];
    for (let time = 0; time < DURATION; time += 0.05) {
      const { scene, beat, kick, snare, flash, fade } = momentAt(time);
      if (seen[seen.length - 1] !== scene) seen.push(scene);
      expect(beat).toBeCloseTo(time / BEAT - startOf(scene), 5);
      for (const force of [kick, snare, flash, fade]) expect(force >= 0 && force <= 1).toBe(true);
    }
    expect(seen).toEqual(SCENES.map(({ id }) => id));
    expect(momentAt(DURATION + 10).fade).toBe(1);
  });

  it('ne donne jamais plus de trois éclairs par seconde', () => {
    const cuts = SCENES.map(({ id }) => startOf(id) * BEAT).concat((startOf('cheese') + SLAM) * BEAT);
    const sorted = [...cuts].sort((one, other) => one - other);
    sorted.slice(3).forEach((cut, index) => expect(cut - sorted[index]).toBeGreaterThan(1));
    // Les coups de caisse éclairent l'image, sans dépasser ce rythme non plus.
    for (const { kicks } of Object.values(DRUMS)) kicks.slice(3).forEach((kick, index) => expect((kick - kicks[index]) * BEAT).toBeGreaterThan(1));
  });

  it.each(TEXTS)('fait entrer chaque texte à sa place, en %s', (_, { scroll }) => {
    const joined = joinScroll(scroll);
    for (const { id } of SCENES) {
      const text = scroll[id];
      if (!text) continue;
      expect(joined.slice(columnOf(id), columnOf(id) + text.length)).toBe(text);
      // Il entre par la droite au moment où le tableau commence.
      expect(Math.abs(scrollAt(startOf(id) * BEAT) / CHAR - columnOf(id))).toBeLessThanOrEqual(0.5);
    }
    // Le « NON » coupe la parole : tout ce texte-là est à l'écran, et rien n'en reste au tableau suivant.
    const last = columnOf('cheese') + scroll.cheese!.length;
    expect(last).toBeLessThanOrEqual(scrollAt((startOf('cheese') + SLAM) * BEAT) / CHAR);
    expect(columnOf('oven') - last).toBeGreaterThanOrEqual(22);
  });

  it.each(TEXTS)('n’écrit que des lettres de la police DOS, et tient dans l’image des textes, en %s', (_, words) => {
    const all = wordsOf(words);
    for (const word of [joinScroll(words.scroll), ...all]) expect(word).toMatch(DRAWN);
    let [line, column] = [Math.ceil(joinScroll(words.scroll).length / PER_LINE), 0];
    for (const word of all) {
      if (column + word.length * CHAR > 1024) [line, column] = [line + 1, 0];
      column += (word.length + 1) * CHAR;
    }
    expect(line).toBeLessThan(16);
    // Un écran compte au moins 189 pixels de texte en largeur.
    for (const word of [words.present, ...words.end, ...words.cheese]) expect(word.length * CHAR).toBeLessThan(180);
    for (let time = 0; time < DURATION; time += 0.1) for (const { word } of labelsAt(momentAt(time), words)) expect(all).toContain(word);
  });

  it('fait tomber le texte après le « NON », pas avant', () => {
    const slam = (startOf('cheese') + SLAM) * BEAT;
    expect(fallAt(momentAt(slam - 0.1))).toBe(0);
    expect(fallAt(momentAt(slam + 0.5))).toBeCloseTo(0.5, 2);
    expect(fallAt(momentAt(startOf('oven') * BEAT + 0.1))).toBe(0);
  });
});

describe('Les effets, une fois tassés', () => {
  it('perdent leurs commentaires et leurs espaces, pas leurs directives', () => {
    const source = '//#include gratin\n// Un commentaire.\nfloat a( float x ) {\n  return x - -1. + 2.; // fin\n}\n#define N 3\nvoid main() { color = vec4( a( 1. ) ); }';
    expect(pack(source)).toBe('//#include gratin\nfloat a(float x){return x - -1.+2.;}\n#define N 3\nvoid main(){color=vec4(a(1.));}');
  });
});

describe('Le synthétiseur', () => {
  it('joue la bonne note, le temps demandé', () => {
    const synth = new Synth(0.5);
    synth.tone({ at: 0.1, seconds: 0.3, parts: [[440, 1, 0, 'sine']], level: hold(0.5, 0.28, 0.01, 0.02) });
    const [left] = synth.music;
    expect(left.subarray(0, 0.1 * RATE - 1).every((sample) => sample === 0)).toBe(true);
    expect(left.subarray(0.41 * RATE).every((sample) => sample === 0)).toBe(true);
    let crossings = 0;
    for (let index = 0.15 * RATE; index < 0.35 * RATE; index += 1) if (left[index - 1] < 0 !== left[index] < 0) crossings += 1;
    expect(crossings / 2 / 0.2).toBeCloseTo(440, -1);
    expect(Math.max(...left.subarray(0.15 * RATE, 0.35 * RATE))).toBeCloseTo(0.5, 1);
  });

  it('monte, tient et s’éteint', () => {
    expect([strike(1, 0.5)(0.002), strike(1, 0.5)(0.5)]).toEqual([expect.closeTo(1, 1), 0]);
    expect([hold(0.4, 1)(0.5), hold(0.4, 1)(1.2)]).toEqual([0.4, 0]);
    expect([glide(100, 400, 2)(1), glide(100, 400, 2)(9)]).toEqual([expect.closeTo(200), 400]);
  });

  it.each(SCENES.map(({ id }) => id))('compose « %s » sans saturer ni se taire', (id) => {
    const { drums, music, echo, room } = compose(id);
    for (const track of [...drums, ...music, echo, room]) {
      let peak = 0;
      for (const sample of track) peak = Math.max(peak, Number.isFinite(sample) ? Math.abs(sample) : Infinity);
      expect(peak).toBeLessThan(4);
      if (track === music[0] || track === drums[0]) expect(peak).toBeGreaterThan(0.1);
    }
  });
});
