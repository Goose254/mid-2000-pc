/** Le synthétiseur de la Démo : il calcule les échantillons lui-même, vingt fois plus vite qu'un millier de nœuds Web Audio. */
export const RATE = 44100;
/** Les réglages d'un son bougent tous les 32 échantillons. */
const STEP = 32;

type Wave = 'saw' | 'square' | 'sine';
/** Une oscillation : hauteur, force, place entre les oreilles (-1 à 1). */
export type Part = [frequency: number, gain: number, pan?: number, wave?: Wave];
type Curve = (age: number) => number;

interface Sends {
  /** `drums` ne baisse pas quand la grosse caisse frappe. */
  to?: 'drums' | 'music';
  echo?: number;
  room?: number;
}
export interface Tone extends Sends {
  /** Début et durée, en secondes. */
  at: number;
  seconds: number;
  parts: Part[];
  level: Curve;
  /** Filtre passe-bas : sa fréquence et sa résonance. */
  cut?: Curve;
  /** Ou passe-bande, à une fréquence fixe. */
  band?: number;
  resonance?: number;
  /** Multiplie la hauteur. */
  bend?: Curve;
  /** Sature le son : 0 pour rien. */
  drive?: number;
}
export interface Hiss extends Sends {
  at: number;
  seconds: number;
  type: 'low' | 'band' | 'high';
  from: number;
  to_: number;
  level: Curve;
  resonance?: number;
}

/** Arrondit le saut d'une dent de scie, qui sonnerait faux dans l'aigu. */
const blep = (phase: number, speed: number): number => {
  if (phase < speed) {
    const x = phase / speed;
    return x + x - x * x - 1;
  }
  if (phase > 1 - speed) {
    const x = (phase - 1) / speed;
    return x * x + x + x + 1;
  }
  return 0;
};
const saw = (phase: number, speed: number): number => 2 * phase - 1 - blep(phase, speed);

const NOISE = (() => {
  const samples = new Float32Array(RATE * 2);
  let seed = 1234;
  for (let index = 0; index < samples.length; index += 1) samples[index] = ((seed = (seed * 48271) % 2147483647) / 1073741823.5) - 1;
  return samples;
})();

export class Synth {
  readonly length: number;
  readonly drums: [Float32Array, Float32Array];
  readonly music: [Float32Array, Float32Array];
  readonly echo: Float32Array;
  readonly room: Float32Array;

  constructor(seconds: number) {
    this.length = Math.ceil(seconds * RATE);
    const track = () => new Float32Array(this.length);
    this.drums = [track(), track()];
    this.music = [track(), track()];
    this.echo = track();
    this.room = track();
  }

  tone({ at, seconds, parts, level, band, cut = band === undefined ? undefined : () => band, resonance = 0.8, bend, drive = 0, to = 'music', echo = 0, room = 0 }: Tone): void {
    const [left, right] = this[to];
    const start = Math.round(at * RATE);
    const end = Math.min(this.length, start + Math.round(seconds * RATE));
    const count = parts.length;
    const phases = Float64Array.from({ length: count }, (_, index) => (index * 0.377) % 1);
    const speeds = Float64Array.from(parts, ([frequency]) => frequency / RATE);
    const lefts = Float64Array.from(parts, ([, gain, pan = 0]) => gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2);
    const rights = Float64Array.from(parts, ([, gain, pan = 0]) => gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2);
    const waves = parts.map(([, , , wave = 'saw']) => wave);
    const [k, sends] = [1 / resonance, echo > 0 || room > 0];
    let [l1, l2, r1, r2] = [0, 0, 0, 0];
    let gain = level(0);
    for (let from = start; from < end; from += STEP) {
      const age = (from - start) / RATE;
      const stop = Math.min(end, from + STEP);
      const slope = (level(age + STEP / RATE) - gain) / STEP;
      const pitch = bend ? bend(age) : 1;
      const g = cut ? Math.tan(Math.PI * Math.min(0.45, cut(age) / RATE)) : 0;
      const a1 = 1 / (1 + g * (g + k));
      const a2 = g * a1;
      const a3 = g * a2;
      for (let index = from; index < stop; index += 1) {
        let l = 0;
        let r = 0;
        for (let part = 0; part < count; part += 1) {
          const speed = speeds[part] * pitch;
          let phase = phases[part] + speed;
          if (phase >= 1) phase -= 1;
          phases[part] = phase;
          const wave = waves[part];
          const value = wave === 'saw' ? saw(phase, speed) : wave === 'sine' ? Math.sin(phase * 2 * Math.PI) : (saw(phase, speed) - saw(phase < 0.5 ? phase + 0.5 : phase - 0.5, speed)) * 0.8;
          l += value * lefts[part];
          r += value * rights[part];
        }
        if (cut) {
          const [x, y] = [l - l2, r - r2];
          const [vl, vr] = [a1 * l1 + a2 * x, a1 * r1 + a2 * y];
          l = l2 + a2 * l1 + a3 * x;
          r = r2 + a2 * r1 + a3 * y;
          l1 = 2 * vl - l1;
          l2 = 2 * l - l2;
          r1 = 2 * vr - r1;
          r2 = 2 * r - r2;
          if (band !== undefined) {
            l = k * vl;
            r = k * vr;
          }
        }
        if (drive > 0) {
          l = Math.tanh(l * drive);
          r = Math.tanh(r * drive);
        }
        l *= gain;
        r *= gain;
        gain += slope;
        left[index] += l;
        right[index] += r;
        if (sends) {
          const both = (l + r) / 2;
          this.echo[index] += both * echo;
          this.room[index] += both * room;
        }
      }
    }
  }

  /** Bruit filtré : cymbales, souffles, chocs. */
  hiss({ at, seconds, type, from, to_, level, resonance = 0.8, to = 'drums', echo = 0, room = 0 }: Hiss): void {
    const [left, right] = this[to];
    const start = Math.round(at * RATE);
    const end = Math.min(this.length, start + Math.round(seconds * RATE));
    const k = 1 / resonance;
    let [s1, s2, gain] = [0, 0, level(0)];
    const shift = (start * 7) % NOISE.length;
    for (let first = start; first < end; first += STEP) {
      const age = (first - start) / RATE;
      const stop = Math.min(end, first + STEP);
      const slope = (level(age + STEP / RATE) - gain) / STEP;
      const g = Math.tan(Math.PI * Math.min(0.45, (from * (to_ / from) ** (age / seconds)) / RATE));
      const a1 = 1 / (1 + g * (g + k));
      const a2 = g * a1;
      const a3 = g * a2;
      for (let index = first; index < stop; index += 1) {
        const input = NOISE[(index - start + shift) % NOISE.length];
        const x = input - s2;
        const band = a1 * s1 + a2 * x;
        const low = s2 + a2 * s1 + a3 * x;
        s1 = 2 * band - s1;
        s2 = 2 * low - s2;
        const value = (type === 'low' ? low : type === 'band' ? k * band : input - k * band - low) * gain;
        gain += slope;
        left[index] += value;
        right[index] += value;
        this.echo[index] += value * echo;
        this.room[index] += value * room;
      }
    }
  }
}

/** Monte en `attack` secondes, puis s'éteint : silence à `seconds`. */
export const strike =
  (level: number, seconds: number, attack = 0.002): Curve =>
  (age) =>
    age < attack ? (level * age) / attack : level * Math.exp((-6.5 * (age - attack)) / seconds) * Math.max(0, Math.min(1, (seconds - age) * 300));
/** Monte, tient, puis lâche au bout de `seconds`. */
export const hold =
  (level: number, seconds: number, attack = 0.01, release = 0.05): Curve =>
  (age) =>
    level * Math.min(1, age / attack) * (age < seconds ? 1 : Math.max(0, 1 - (age - seconds) / release));
/** Glisse d'une valeur à l'autre en `seconds`, puis reste. */
export const glide =
  (from: number, to: number, seconds: number): Curve =>
  (age) =>
    from * (to / from) ** Math.min(1, age / seconds);

let hall: AudioBuffer | null = null;
/** L'écho d'une cuisine un peu grande. */
const hallOf = (audio: BaseAudioContext): AudioBuffer => {
  if (hall) return hall;
  hall = audio.createBuffer(2, RATE * 1.8, RATE);
  [0, 1].forEach((channel) => {
    const samples = hall!.getChannelData(channel);
    let low = 0;
    for (let index = 0; index < samples.length; index += 1) {
      const age = index / RATE;
      low += (NOISE[(index * (channel + 1) + channel * 977) % NOISE.length] - low) * (0.75 - 0.3 * age);
      samples[index] = low * Math.exp(-3.6 * age) * Math.min(1, age * 90);
    }
  });
  return hall;
};

/** Assemble les pistes : la musique plie sous la grosse caisse, l'écho va d'une oreille à l'autre, et le tout est tassé. */
export const mix = (synth: Synth, kicks: number[], beat: number): Promise<AudioBuffer> => {
  const audio = new OfflineAudioContext(2, synth.length, RATE);
  const play = (...channels: Float32Array[]): AudioBufferSourceNode => {
    const buffer = audio.createBuffer(channels.length, synth.length, RATE);
    channels.forEach((samples, index) => buffer.getChannelData(index).set(samples));
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.start();
    return source;
  };
  const press = audio.createDynamicsCompressor();
  press.threshold.value = -12;
  press.ratio.value = 3;
  press.attack.value = 0.005;
  press.release.value = 0.18;
  const warm = audio.createWaveShaper();
  warm.curve = Float32Array.from({ length: 1025 }, (_, index) => Math.tanh((index / 512 - 1) * 1.25) * 0.86);
  const output = audio.createGain();
  output.gain.value = 0.62;
  press.connect(output).connect(warm).connect(audio.destination);
  play(...synth.drums).connect(press);

  const music = audio.createGain();
  for (const kick of kicks) {
    music.gain.setValueAtTime(0.32, kick * beat);
    music.gain.linearRampToValueAtTime(1, (kick + 0.6) * beat);
  }
  play(...synth.music).connect(music).connect(press);

  const [left, right, back, dull, merge] = [audio.createDelay(1), audio.createDelay(1), audio.createGain(), audio.createBiquadFilter(), audio.createChannelMerger(2)];
  left.delayTime.value = right.delayTime.value = beat * 0.75;
  back.gain.value = 0.4;
  dull.frequency.value = 3200;
  play(synth.echo).connect(left).connect(right).connect(dull).connect(back).connect(left);
  left.connect(merge, 0, 0);
  right.connect(merge, 0, 1);
  merge.connect(music);

  const reverb = audio.createConvolver();
  reverb.buffer = hallOf(audio);
  play(synth.room).connect(reverb).connect(press);
  return audio.startRendering();
};
