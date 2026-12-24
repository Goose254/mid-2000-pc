/** La musique de la Démo : aucun fichier, chaque tableau est synthétisé hors ligne au lancement. */
import { frequencyOf, parsePart, ScoreNote } from '@/common/sound/score';
import { BEAT, beatsOf, DRUMS, IGNITION, KNIFE, SceneId, SLAM } from './script';
import { glide, Hiss, hold, mix, Part, strike, Synth, Tone } from './synth';

/** Secondes laissées aux échos après la fin d'un tableau. */
const TAIL = 2.4;

/** Ré mineur, une mesure par accord, et la note grave de chacun. */
const CHORDS = ['D4 F4 A4', 'D4 F4 Bb4', 'C4 F4 A4', 'C4 E4 G4', 'D4 F4 A4', 'D4 F4 Bb4', 'D4 G4 Bb4', 'C#4 E4 A4'].map((chord) => chord.split(' ').map(frequencyOf));
const ROOTS = ['D2', 'Bb1', 'F2', 'C2', 'D2', 'Bb1', 'G1', 'A1'].map(frequencyOf);
/** L'air du gratin, puis sa version de console. */
const THEME = 'A4:3 D5:3 F5:2 | E5:3 F5:1 D5:4 | C5:3 F5:3 A5:2 | G5:3 A5:1 E5:4 | F5:3 A5:3 D6:2 | C6:3 D6:1 Bb5:4 | Bb5:3 A5:3 G5:2 | A5:2 E5:2 C#5:2 A4:2';
const JINGLE =
  'D5 F5 A5 F5 D5:2 A4 D5 | F5 G5 F5 D5 Bb4:2 D5:2 | C5 F5 A5 C6 A5:2 F5 C5 | E5 G5 C6 G5 E5:2 C5:2 | D5 F5 A5 D6 A5:2 F5 A5 | Bb5 A5 F5 D5 F5:2 Bb5:2 | G5 Bb5 D6 Bb5 G5:2 D5 G5 | A5 C#6 E6 C#6 A5:4';

const line = (text: string, from = 0): ScoreNote[] => parsePart(text, { instrument: 'lead', unit: BEAT / 2, gain: 1, start: from * BEAT });
const steps = (from: number, to: number, step: number): number[] => Array.from({ length: Math.round((to - from) / step) }, (_, index) => from + index * step);

/** Les instruments d'un tableau. Moments et durées sont en temps, sauf `seconds`. */
class Studio {
  constructor(readonly synth: Synth) {}

  // --- Percussions -------------------------------------------------------------

  kick(beat: number, level = 0.95): void {
    this.ping(beat, 165, 47, 0.085, 0.34, level, { to: 'drums' });
    this.hiss(beat, 'high', 3000, 3000, 0.008, level * 0.4);
  }
  clap(beat: number, level = 0.5): void {
    for (const late of [0, 0.011, 0.023]) this.hiss(beat + late / BEAT, 'band', 1700, 1500, late === 0.023 ? 0.17 : 0.02, level * 1.5, 0.25);
    this.ping(beat, 210, 170, 0.05, 0.09, level * 0.5, { to: 'drums' });
  }
  /** Le couteau sur la planche. */
  knife(beat: number, level = 0.5): void {
    this.ping(beat, 1250, 640, 0.025, 0.07, level, { to: 'drums', room: 0.2 });
    this.ping(beat, 260, 190, 0.03, 0.09, level * 0.9, { to: 'drums' });
    this.hiss(beat, 'high', 4200, 4200, 0.012, level * 0.8);
  }
  hat(beat: number, level = 0.16, isOpen = false): void {
    this.hiss(beat, 'high', 8200, 8200, isOpen ? 0.2 : 0.036, level);
  }
  crash(beat: number, level = 0.32): void {
    this.hiss(beat, 'high', 4300, 6500, 1.7, level, 0.3);
    this.ping(beat, 95, 31, 0.5, 1.1, 0.6, { to: 'drums' });
  }
  /** Du bruit qui monte vers un changement de tableau. */
  rise(from: number, to: number, level = 0.22): void {
    const seconds = (to - from) * BEAT;
    this.synth.hiss({ at: from * BEAT, seconds, type: 'band', from: 350, to_: 8500, resonance: 1.6, level: (age) => level * 1.6 * (age / seconds) ** 2 });
  }
  hiss(beat: number, type: Hiss['type'], from: number, to_: number, seconds: number, level: number, room = 0): void {
    this.synth.hiss({ at: beat * BEAT, seconds, type, from, to_, level: strike(level, seconds, 0.0005), room });
  }
  /** Une note qui plonge : caisse, planche, bulle. */
  ping(beat: number, from: number, to: number, dive: number, seconds: number, level: number, sends: Pick<Tone, 'to' | 'room'> = {}): void {
    this.synth.tone({ at: beat * BEAT, seconds, parts: [[from, 1, 0, 'sine']], level: strike(level, seconds, 0.001), bend: glide(1, to / from, dive), ...sends });
  }

  // --- Notes -------------------------------------------------------------------

  /** Plusieurs scies à peine désaccordées dans un même filtre. */
  saws(beat: number, beats: number, notes: number[], level: number, [cutFrom, cutTo]: [number, number], { attack = 0.01, release = 0.12, echo = 0, room = 0.15, voices = 5 } = {}): void {
    const parts = notes.flatMap((note) =>
      Array.from({ length: voices }, (_, voice): Part => {
        const side = (voice / (voices - 1)) * 2 - 1;
        return [note * 2 ** ((side * 15 + side * side * 3) / 1200), 1, side * 0.75];
      })
    );
    const seconds = beats * BEAT;
    this.synth.tone({ at: beat * BEAT, seconds: seconds + release, parts, level: hold(level, seconds, attack, release), cut: glide(cutFrom, cutTo, seconds), echo, room });
  }
  /** Corde pincée des arpèges. */
  pluck(beat: number, note: number, level: number, cut: number, pan = 0): void {
    this.synth.tone({ at: beat * BEAT, seconds: 0.2, parts: [[note * 0.996, 1, pan], [note * 1.004, 1, pan]], level: strike(level, 0.2), cut: glide(cut, cut * 0.22, 0.13), resonance: 1.8, echo: 0.35 });
  }
  bass(beat: number, beats: number, note: number, level = 0.42, cut = 620): void {
    const seconds = beats * BEAT - 0.02;
    const at = beat * BEAT;
    this.synth.tone({ at, seconds: seconds + 0.02, parts: [[note * 0.998, 1], [note * 1.003, 1]], level: hold(level, seconds, 0.005, 0.02), cut: glide(cut, cut * 0.35, seconds), resonance: 1.6 });
    this.synth.tone({ at, seconds: seconds + 0.02, parts: [[note, 1, 0, 'sine']], level: hold(level, seconds, 0.005, 0.02) });
  }
  /** Ligne acide : une seule scie, un filtre qui couine, des notes liées. */
  acid(notes: { beat: number; note: number; isHard: boolean }[], level: number, open: (beat: number) => number): void {
    notes.forEach(({ beat, note, isHard }, index) => {
      const before = isHard || index === 0 ? note : notes[index - 1].note;
      const cut = open(beat);
      this.synth.tone({
        at: beat * BEAT,
        seconds: BEAT * 0.25,
        parts: [[note, 1]],
        level: hold(isHard ? level * 1.3 : level, BEAT * 0.19, 0.003, BEAT * 0.05),
        cut: glide(cut * (isHard ? 2.6 : 1.3), Math.max(120, cut * 0.45), 0.1),
        resonance: 7,
        bend: glide(before / note, 1, 0.03),
        drive: 1.6,
        echo: 0.22,
      });
    });
  }
  /** Voix de console : une onde carrée qui tremble quand elle dure. */
  chip(beat: number, beats: number, note: number, level: number, echo = 0.25): void {
    const seconds = beats * BEAT * 0.94;
    this.synth.tone({
      at: beat * BEAT,
      seconds,
      parts: [[note, 1, 0, 'square']],
      level: (age) => level * (1 - 0.38 * Math.min(1, age / 0.1)) * Math.min(1, age / 0.002, (seconds - age) / 0.01),
      bend: (age) => 1 + 0.013 * Math.min(1, Math.max(0, age - 0.16) / 0.24) * Math.sin(age * 39),
      echo,
    });
  }
  /** Un accord joué par une seule voix, une note par cinquantième de seconde. */
  flicker(beat: number, beats: number, notes: number[], level: number): void {
    const seconds = beats * BEAT;
    this.synth.tone({ at: beat * BEAT, seconds, parts: [[notes[0], 1, 0, 'square']], level: strike(level, seconds * 2.4), bend: (age) => notes[Math.floor(age / 0.02) % notes.length] / notes[0], cut: () => 5200 });
  }
  /** Accordéon musette : des anches qui ne sont pas d'accord. `fall` : il tombe par terre. */
  squeeze(beat: number, beats: number, notes: number[], level: number, fall = 1): void {
    const seconds = beats * BEAT * 0.95;
    const parts = notes.flatMap((note): Part[] => [[note * 0.9925, 0.3, -0.3, 'square'], [note, 0.3, 0], [note * 1.008, 0.3, 0.3, 'square'], [note / 2, 0.16, 0, 'square']]);
    this.synth.tone({ at: beat * BEAT, seconds: seconds + 0.05, parts, level: hold(level, seconds, 0.035), cut: () => 3400, bend: glide(1, fall, seconds), room: 0.3 });
  }
  /** Cloche, et minuterie du four. */
  bell(beat: number, note: number, level: number, seconds = 1.4): void {
    for (const [ratio, part, life] of [[1, 1, 1], [2.76, 0.4, 0.6], [5.4, 0.18, 0.35]]) this.ping(beat, note * ratio, note * ratio, 0.01, seconds * life, level * part, { room: 0.5 });
  }
  /** « Non », dit par des scies à travers la bouche d'un robot : N, puis ON. */
  refuse(beat: number, level: number): void {
    const parts = ['D2', 'D3', 'A3', 'D4'].flatMap((name): Part[] => [[frequencyOf(name) * 0.995, 1, -0.2], [frequencyOf(name) * 1.005, 1, 0.2]]);
    const bend = (age: number) => (age < 0.16 ? 1.06 - (0.06 * age) / 0.16 : age < 0.5 ? 1 : 1 - (0.11 * (age - 0.5)) / 0.45);
    // Chaque résonance de la bouche : fréquence, finesse, force pendant le N puis pendant le ON.
    for (const [frequency, resonance, shut, open] of [[250, 3, 1.3, 0.35], [470, 6, 0.1, 1.5], [860, 8, 0.02, 1.3], [2500, 9, 0.02, 0.45]]) {
      const mouth = (age: number) => shut + (open - shut) * Math.max(0, Math.min(1, (age - 0.1) / 0.05, (0.82 - age) / 0.16));
      this.synth.tone({ at: beat * BEAT, seconds: 0.95, parts, level: (age) => level * mouth(age) * Math.min(1, age / 0.02, (0.95 - age) / 0.2), bend, band: frequency, resonance, to: 'drums', echo: 0.4, room: 0.4 });
    }
  }
}

// --- La partition -------------------------------------------------------------

/** Rythme commun : caisses, et cymbales entre les temps. */
const beatBox = (studio: Studio, id: SceneId, hats: (beat: number) => number): void => {
  DRUMS[id].kicks.forEach((beat) => studio.kick(beat));
  for (const beat of steps(0, beatsOf(id), 0.25)) {
    const level = hats(beat);
    if (level > 0) studio.hat(beat, level, beat % 1 === 0.5);
  }
};
const barOf = (beat: number): number => Math.floor(beat / 4) % 8;
/** Basse qui roule entre les coups de caisse. */
const roll = (studio: Studio, from: number, to: number, cut: number): void => {
  for (const beat of steps(from, to, 0.25)) if (beat % 1 !== 0) studio.bass(beat, 0.23, ROOTS[barOf(beat)] * (beat % 1 === 0.75 ? 2 : 1), 0.4, cut);
};
const ARP = [0, 1, 2, 3, 2, 1, 3, 2];
const arpeggio = (studio: Studio, from: number, to: number, level: number, cut: (beat: number) => number): void => {
  steps(from, to, 0.25).forEach((beat, index) => {
    const chord = CHORDS[barOf(beat)];
    const step = ARP[index % 8];
    studio.pluck(beat, step === 3 ? chord[0] * 2 : chord[step], level, cut(beat), index % 2 === 0 ? -0.4 : 0.4);
  });
};
const sing = (notes: ScoreNote[], play: (beat: number, beats: number, note: number) => void): void => notes.forEach(({ at, length, frequency }) => play(at / BEAT, length / BEAT, frequency));

const PARTS: Record<SceneId, (studio: Studio) => void> = {
  gas: (studio) => {
    studio.hiss(1, 'band', 2400, 1800, 0.03, 0.5);
    studio.hiss(2, 'band', 5200, 4600, 6 * BEAT, 0.07);
    for (const beat of steps(4, IGNITION, 0.5)) {
      studio.hiss(beat, 'band', 3400, 2600, 0.018, 0.9);
      studio.hiss(beat, 'band', 2100, 1500, 0.03, 0.4, 0.02);
    }
    // Vouf.
    studio.hiss(IGNITION, 'low', 2600, 160, 0.9, 1.1);
    studio.ping(IGNITION, 110, 34, 0.4, 1.2, 0.8);
    studio.hiss(IGNITION, 'band', 420, 380, 8 * BEAT, 0.12);
    DRUMS.gas.kicks.slice(1).forEach((beat) => studio.kick(beat, 0.7));
    studio.saws(IGNITION, 8, ['D3', 'A3', 'D4', 'F4'].map(frequencyOf), 0.05, [220, 1500], { attack: 1, release: 0.2, room: 0.5 });
    arpeggio(studio, 12, 16, 0.09, (beat) => 500 + (beat - 12) * 220);
    studio.rise(12, 16);
  },
  potato: (studio) => {
    studio.crash(0);
    beatBox(studio, 'potato', (beat) => (beat >= KNIFE ? 0 : beat % 1 === 0.5 ? 0.2 : beat >= 12 && beat % 0.5 !== 0 ? 0.08 : 0));
    for (const beat of steps(0, 12, 0.5)) if (beat % 1 !== 0) studio.bass(beat, 0.42, ROOTS[barOf(beat)], 0.42, 480);
    roll(studio, 12, KNIFE, 620);
    arpeggio(studio, 0, KNIFE, 0.08, (beat) => 900 + beat * 95);
    sing(line(THEME).filter(({ at }) => at < KNIFE * BEAT), (beat, beats, note) => studio.chip(beat, beats, note, 0.125, 0.4));
    // L'économe : fchht.
    for (const beat of steps(1.5, KNIFE, 2)) studio.hiss(beat, 'band', 2300, 5600, 0.2, 0.22);
    studio.saws(KNIFE, 4, CHORDS[6], 0.04, [600, 1500], { attack: 0.2, room: 0.4 });
    studio.saws(KNIFE + 4, 4, CHORDS[7], 0.045, [1300, 5000], { attack: 0.1, room: 0.4 });
    for (const beat of [...steps(24, 28, 1), ...steps(28, 30, 0.5), ...steps(30, 32, 0.25)]) studio.knife(beat, beat % 1 === 0 ? 0.62 : 0.42);
    studio.rise(24, 32, 0.26);
  },
  tunnel: (studio) => {
    studio.crash(0, 0.4);
    beatBox(studio, 'tunnel', (beat) => (beat % 1 === 0.5 ? 0.24 : beat % 0.5 !== 0 ? 0.1 : 0.05));
    DRUMS.tunnel.snares.forEach((beat) => {
      studio.clap(beat);
      studio.knife(beat, 0.26);
    });
    const riff = [0, 0, 12, 0, 3, 0, 12, 10, 0, 0, 12, 0, 7, 5, 3, 12];
    studio.acid(
      steps(0, 32, 0.25).filter((beat) => Math.round(beat * 4) % 16 !== 3).map((beat) => {
        const step = Math.round(beat * 4) % 16;
        return { beat, note: ROOTS[barOf(beat)] * 2 ** (riff[step] / 12), isHard: step % 3 === 0 };
      }),
      0.17,
      (beat) => 260 + 900 * (beat / 32) ** 1.4 + 180 * Math.sin(beat * 0.8)
    );
    for (const beat of steps(0, 32, 1)) studio.bass(beat + 0.5, 0.3, ROOTS[barOf(beat)], 0.3, 260);
    for (const bar of steps(0, 8, 1)) for (const beat of [0, 1.5, 3]) studio.saws(bar * 4 + beat, 0.34, CHORDS[bar], 0.045, [3600, 900], { release: 0.08, echo: 0.3 });
    // Des rondelles passent près de l'oreille.
    for (const beat of steps(2, 32, 4)) studio.hiss(beat, 'band', 700, 2600, 0.4, 0.16);
    arpeggio(studio, 16, 32, 0.085, (beat) => 1500 + (beat - 16) * 160);
  },
  cream: (studio) => {
    studio.crash(0);
    beatBox(studio, 'cream', (beat) => (beat % 1 === 0.5 ? 0.2 : beat % 0.5 !== 0 ? 0.06 : 0));
    DRUMS.cream.snares.forEach((beat) => studio.clap(beat, 0.42));
    for (const bar of steps(0, 8, 1)) {
      studio.saws(bar * 4, 4, CHORDS[bar], 0.034, [1400, 2600], { attack: 0.08, release: 0.3, room: 0.4 });
      for (const [beat, beats] of [[0.5, 0.45], [1.5, 0.45], [2.5, 0.9], [3.5, 0.45]]) studio.bass(bar * 4 + beat, beats, ROOTS[bar], 0.42, 520);
    }
    sing(line(THEME), (beat, beats, note) => studio.saws(beat, beats * 0.92, [note], 0.075, [5200, 2400], { attack: 0.012, release: 0.09, echo: 0.35, room: 0.25, voices: 7 }));
    arpeggio(studio, 0, 32, 0.045, () => 2600);
    // Glou.
    for (const beat of [3.25, 3.5, 11.25, 11.5, 11.75, 19.25, 19.5, 27.25, 27.5, 27.75]) studio.ping(beat, 190 + (beat % 1) * 120, 460, 0.07, 0.11, 0.3, { room: 0.3 });
  },
  cheese: (studio) => {
    // Le bal musette du gruyère, jusqu'à ce qu'on y mette fin.
    sing(line(THEME).filter(({ at }) => at < 15.5 * BEAT), (beat, beats, note) => studio.squeeze(beat, beats, [note], 0.2));
    for (const beat of steps(0, 15, 1)) {
      if (beat % 2 === 0) studio.squeeze(beat, 0.7, [ROOTS[barOf(beat)] * (beat % 4 === 0 ? 2 : 3)], 0.2);
      else studio.squeeze(beat, 0.35, CHORDS[barOf(beat)], 0.09);
    }
    for (const beat of [12, 13, 14, 14.5, 15, 15.25, 15.5, 15.75]) studio.knife(beat, 0.2 + (beat - 12) * 0.08);
    studio.rise(8, 15.9, 0.3);
    studio.crash(SLAM, 0.5);
    studio.kick(SLAM, 1.1);
    studio.refuse(SLAM, 0.75);
    studio.squeeze(SLAM, 2.4, CHORDS[4], 0.1, 0.32);
    for (const beat of steps(19, 20, 0.25)) studio.clap(beat, 0.2 + (beat - 19) * 0.4);
    studio.rise(18, 20, 0.2);
  },
  oven: (studio) => {
    studio.crash(0, 0.45);
    beatBox(studio, 'oven', (beat) => (beat % 1 === 0.5 ? 0.27 : beat % 0.5 !== 0 ? 0.11 : 0.06));
    DRUMS.oven.snares.forEach((beat) => studio.clap(beat, 0.5));
    roll(studio, 0, 32, 900);
    for (const bar of steps(0, 8, 1)) studio.saws(bar * 4, 4, CHORDS[bar], 0.03, [2200, 3800], { attack: 0.02, release: 0.1, room: 0.3 });
    sing(line(THEME), (beat, beats, note) => studio.saws(beat, beats * 0.94, [note, note * 2], 0.088, [7200, 3600], { attack: 0.008, release: 0.08, echo: 0.3, room: 0.25 }));
    arpeggio(studio, 0, 32, 0.042, (beat) => 2400 + beat * 40);
    // Ça grésille.
    for (let index = 0; index < 60; index += 1) studio.hiss((index * 0.533 + (index % 7) * 0.09) % 31, 'band', 4200 + (index % 5) * 700, 3800, 0.012, 0.22);
    studio.rise(28, 32, 0.24);
  },
  cloth: (studio) => {
    studio.crash(0, 0.3);
    beatBox(studio, 'cloth', (beat) => (beat % 0.5 === 0 ? 0.17 : 0.07));
    DRUMS.cloth.snares.forEach((beat) => studio.clap(beat, 0.5));
    for (const bar of steps(0, 8, 1)) {
      for (const beat of [0, 1, 2, 3]) studio.flicker(bar * 4 + beat, 0.8, CHORDS[bar].map((note) => note * (beat % 2 === 0 ? 1 : 2)), 0.05);
      for (const [beat, octave] of [[0, 1], [0.75, 1], [1.5, 2], [2, 1], [2.5, 2], [3, 1], [3.5, 2], [3.75, 2]]) studio.bass(bar * 4 + beat, 0.22, ROOTS[bar] * octave, 0.4, 1100);
    }
    sing(line(JINGLE), (beat, beats, note) => studio.chip(beat, beats, note, 0.1, 0.3));
    // On essore, il goutte.
    for (const beat of steps(3.5, 32, 4)) studio.ping(beat, 900, 1500, 0.05, 0.07, 0.16, { room: 0.4 });
    studio.rise(28, 32, 0.18);
  },
  dish: (studio) => {
    studio.crash(0, 0.3);
    beatBox(studio, 'dish', (beat) => (beat < 16 && beat % 1 === 0.5 ? 0.16 : 0));
    DRUMS.dish.snares.forEach((beat) => studio.clap(beat, 0.34));
    [4, 5, 6, 7].forEach((bar, index) => {
      studio.saws(index * 4, 4, CHORDS[bar], 0.036, [1800, 1300], { attack: 0.05, release: 0.3, room: 0.45 });
      for (const beat of [0.5, 1.5, 2.5, 3.5]) studio.bass(index * 4 + beat, 0.45, ROOTS[bar], 0.38, 460);
    });
    sing(line(THEME.split('|').slice(4).join('|')), (beat, beats, note) => {
      studio.saws(beat, beats * 0.92, [note], 0.06, [4200, 2000], { release: 0.12, echo: 0.35, room: 0.35, voices: 7 });
      studio.bell(beat, note, 0.05, 0.9);
    });
    // L'accordéon revient, sans le gruyère.
    sing(line('F5:3 E5:1 D5:4 | C#5:3 E5:1 A4:4', 16), (beat, beats, note) => studio.squeeze(beat, beats, [note], 0.17));
    studio.squeeze(16, 3.9, CHORDS[5], 0.07);
    studio.squeeze(20, 3.9, CHORDS[7], 0.07);
    studio.squeeze(24, 3.6, ['D3', 'A3', 'D4', 'F#4', 'A4'].map(frequencyOf), 0.1);
    studio.bell(24, frequencyOf('D6'), 0.05, 2);
    // Ding.
    studio.bell(28, 2050, 0.4, 2.6);
  },
};

/** Joue la partition d'un tableau, sans le mixage. */
export const compose = (id: SceneId): Synth => {
  const synth = new Synth(beatsOf(id) * BEAT + TAIL);
  PARTS[id](new Studio(synth));
  return synth;
};

/** Le son d'un tableau, échos compris. */
export const render = (id: SceneId): Promise<AudioBuffer> => mix(compose(id), DRUMS[id].kicks, BEAT);
