/**
 * Synthétiseur : interprète une partition en calculant les échantillons un à
 * un. Un millier de notes prend une fraction de seconde, là où autant de nœuds
 * Web Audio prendraient plus de temps que le morceau n'en dure.
 */
import { Instrument, ScoreNote } from './score';

export const SAMPLE_RATE = 32000;
/** Le temps que la réverbération s'éteigne. */
const TAIL = 1.5;
/** Notes calculées avant de rendre la main au navigateur. */
const BATCH = 40;

type Voice = (output: Float32Array, note: ScoreNote) => void;

/** Ajoute `length` secondes de son ; `sample` rend l'amplitude à l'instant donné. */
const add = (output: Float32Array, at: number, length: number, sample: (time: number) => number): void => {
  const start = Math.round(at * SAMPLE_RATE);
  const count = Math.min(Math.round(length * SAMPLE_RATE), output.length - start);
  for (let index = 0; index < count; index++) output[start + index] += sample(index / SAMPLE_RATE);
};

/** Attaque en quelques millisecondes, puis extinction qui atteint le silence à `length`. */
const strike = (length: number, attack: number) => (time: number): number =>
  time < attack ? time / attack : Math.exp((-6 * (time - attack)) / length) * Math.min(1, (length - time) * 200);

const struck =
  (partials: [ratio: number, gain: number, decay: number][], attack: number): Voice =>
  (output, { frequency, at, length, gain }) => {
    // Une corde grave résonne plus longtemps qu'une aiguë.
    const ring = Math.max(length, 0.35) * Math.min(1.8, Math.max(1, 260 / frequency + 0.8));
    for (const [ratio, level, decay] of partials) {
      const speed = 2 * Math.PI * frequency * ratio;
      const envelope = strike(ring * decay, attack);
      add(output, at, ring * decay, (time) => Math.sin(speed * time) * envelope(time) * gain * level);
    }
  };

/** Dent de scie adoucie : les premières harmoniques suffisent, et rien ne crisse. */
const softSaw = (phase: number, brightness: number): number => {
  const angle = 2 * Math.PI * phase;
  return Math.sin(angle) + (brightness * Math.sin(2 * angle)) / 2 + (brightness ** 2 * Math.sin(3 * angle)) / 3 + (brightness ** 3 * Math.sin(4 * angle)) / 4;
};

/** Bruit blanc ; `brightness` retire les graves. */
const hiss =
  (brightness: number): Voice =>
  (output, { at, length, gain }) => {
    const envelope = strike(length, 0.001);
    let previous = 0;
    add(output, at, length, (time) => {
      const noise = Math.random() * 2 - 1;
      const sample = noise - previous * brightness;
      previous = noise;
      return sample * envelope(time) * gain * 0.5;
    });
  };

const VOICES: Record<Instrument, Voice> = {
  piano: struck([[1, 0.7, 1], [2, 0.22, 0.7], [3, 0.1, 0.5], [4.02, 0.05, 0.3]], 0.004),
  bell: struck([[1, 0.6, 1], [2.76, 0.18, 0.5], [5.4, 0.06, 0.25]], 0.003),
  lead: (output, { frequency, at, length, gain }) => {
    const envelope = strike(length, 0.005);
    add(output, at, length, (time) => softSaw(frequency * time, 0.9) * envelope(time) * gain);
  },
  bass: (output, { frequency, at, length, gain }) => {
    const swell = (time: number) => Math.min(1, time * 60, (length - time) * 12) * (1 - (0.6 * time) / length);
    add(output, at, length, (time) => softSaw(frequency * time, 0.45) * swell(time) * gain);
  },
  pad: (output, { frequency, at, length, gain }) => {
    const rise = length * 0.3;
    const swell = (time: number) => (time < rise ? time / rise : (length - time) / (length - rise));
    add(output, at, length, (time) => (softSaw(frequency * 0.997 * time, 0.6) + softSaw(frequency * 1.003 * time, 0.6)) * swell(time) * gain * 0.5);
  },
  kick: (output, { at, length, gain }) => {
    const envelope = strike(length, 0.002);
    // La hauteur plonge de 140 à 45 Hz : la phase en est l'intégrale.
    add(output, at, length, (time) => Math.sin(2 * Math.PI * (45 * time + (95 / 30) * (1 - Math.exp(-30 * time)))) * envelope(time) * gain);
  },
  snare: hiss(0.5),
  hat: hiss(0.95),
};

/** Réverbération de Schroeder : quatre échos bouclés, brouillés par deux passe-tout. */
const reverberate = (input: Float32Array, spread: number): Float32Array => {
  const wet = new Float32Array(input.length);
  for (const seconds of [0.0297, 0.0371, 0.0411, 0.0437]) {
    const delay = Math.round((seconds + spread) * SAMPLE_RATE);
    const echo = new Float32Array(input.length);
    for (let index = 0; index < input.length; index++) {
      echo[index] = input[index] + (index >= delay ? echo[index - delay] * 0.8 : 0);
      wet[index] += echo[index] / 4;
    }
  }
  for (const seconds of [0.005, 0.0017]) {
    const delay = Math.round(seconds * SAMPLE_RATE);
    const dry = wet.slice();
    for (let index = delay; index < wet.length; index++) wet[index] = -0.7 * dry[index] + dry[index - delay] + 0.7 * wet[index - delay];
  }
  return wet;
};

export const scoreLength = (notes: ScoreNote[]): number => Math.max(...notes.map(({ at, length }) => at + length)) + TAIL;

const pause = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Les deux canaux du morceau, entre -1 et 1. */
export const synthesize = async (notes: ScoreNote[]): Promise<[Float32Array, Float32Array]> => {
  const dry = new Float32Array(Math.ceil(scoreLength(notes) * SAMPLE_RATE));
  for (let index = 0; index < notes.length; index++) {
    VOICES[notes[index].instrument](dry, notes[index]);
    if (index % BATCH === BATCH - 1) await pause();
  }
  const channels: Float32Array[] = [];
  for (const spread of [0, 0.0012]) {
    channels.push(reverberate(dry, spread));
    await pause();
  }
  let peak = 0;
  for (const channel of channels) {
    for (let index = 0; index < channel.length; index++) {
      channel[index] = dry[index] + channel[index] * 0.12;
      peak = Math.max(peak, Math.abs(channel[index]));
    }
  }
  const scale = peak > 0 ? 0.85 / peak : 0;
  for (const channel of channels) for (let index = 0; index < channel.length; index++) channel[index] *= scale;
  return [channels[0], channels[1]];
};

export const renderScore = async (context: BaseAudioContext, notes: ScoreNote[]): Promise<AudioBuffer> => {
  const [left, right] = await synthesize(notes);
  const buffer = context.createBuffer(2, left.length, SAMPLE_RATE);
  buffer.getChannelData(0).set(left);
  buffer.getChannelData(1).set(right);
  return buffer;
};
