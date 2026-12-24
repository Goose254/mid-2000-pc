/** Bruits du Casse-bureau, tous fabriqués : verre, moteur, feu, mandibules, peinture et éponge. */
import { burst, noiseBuffer, programOutput, tone } from '../sound';

/** Éclats qui tintent en retombant. */
const tinkle = (count: number, during: number, level: number): void => {
  for (let index = 0; index < count; index += 1) tone(2200 + Math.random() * 5200, level * (0.4 + Math.random() * 0.6), 0.05 + Math.random() * 0.22, Math.random() * during);
};

export const hit = (): void => {
  tone(150, 0.7, 0.16, 0, 45);
  burst('highpass', 2600, 0.5, 0.09);
  tinkle(6, 0.22, 0.05);
};

/** Un morceau d'écran arrive par terre ; `size` de 0 à 1. */
export const crash = (size: number): void => {
  tone(90, 0.35 + size * 0.5, 0.3, 0, 34);
  burst('highpass', 1800, 0.3 + size * 0.3, 0.35);
  burst('bandpass', 4200, 0.25, 0.7, 0.05, 2400);
  tinkle(Math.round(8 + size * 22), 0.35 + size * 0.5, 0.05);
};

/** Le marteau traverse le trou et tape sur la tôle. */
export const clang = (): void => {
  [523, 1187, 1913, 2741].forEach((frequency, index) => tone(frequency, 0.13 / (index + 1), 0.55 - index * 0.08, 0, frequency * 0.995, 'triangle'));
  burst('highpass', 3000, 0.25, 0.05);
};

export const splash = (): void => burst('lowpass', 1100, 0.5, 0.16, 0, 180);
export const squeak = (): void => tone(700 + Math.random() * 500, 0.05, 0.09, 0, 1300 + Math.random() * 400);
export const squash = (): void => burst('lowpass', 700, 0.35, 0.07, 0, 200);
export const found = (): void => [784, 988, 1319].forEach((frequency, index) => tone(frequency, 0.12, 0.5, index * 0.09, frequency, 'triangle'));

/** Un bruit qui dure tant qu'on tient le bouton. */
export type Loop = 'saw' | 'flame' | 'termites';
const loops = new Map<Loop, { stop: () => void; set: (level: number) => void }>();

const makers: Record<Loop, (audio: AudioContext, out: GainNode) => AudioScheduledSourceNode[]> = {
  saw: (audio, out) => {
    const engine = audio.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 96;
    const wobble = audio.createOscillator();
    wobble.frequency.value = 27;
    const depth = audio.createGain();
    depth.gain.value = 14;
    wobble.connect(depth).connect(engine.frequency);
    const grain = audio.createBufferSource();
    grain.buffer = noiseBuffer(audio);
    grain.loop = true;
    const edge = audio.createBiquadFilter();
    edge.type = 'bandpass';
    edge.frequency.value = 2900;
    edge.Q.value = 0.8;
    const body = audio.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 1500;
    engine.connect(body).connect(out);
    grain.connect(edge).connect(out);
    return [engine, wobble, grain];
  },
  flame: (audio, out) => {
    const breath = audio.createBufferSource();
    breath.buffer = noiseBuffer(audio);
    breath.loop = true;
    const low = audio.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 620;
    const flicker = audio.createOscillator();
    flicker.frequency.value = 9;
    const depth = audio.createGain();
    depth.gain.value = 260;
    flicker.connect(depth).connect(low.frequency);
    breath.connect(low).connect(out);
    return [breath, flicker];
  },
  termites: (audio, out) => {
    // Des centaines de petits coups secs : du bruit, haché par un autre bruit.
    const jaws = audio.createBufferSource();
    const length = audio.sampleRate;
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let click = 0; click < 46; click += 1) {
      const start = Math.floor(Math.random() * (length - 700));
      for (let index = 0; index < 500; index += 1) samples[start + index] += (Math.random() * 2 - 1) * Math.exp(-index / 70);
    }
    jaws.buffer = buffer;
    jaws.loop = true;
    const dry = audio.createBiquadFilter();
    dry.type = 'bandpass';
    dry.frequency.value = 3200;
    dry.Q.value = 1.2;
    jaws.connect(dry).connect(out);
    return [jaws];
  },
};

/** Règle le niveau d'un bruit continu ; zéro l'arrête. */
export const setLoop = (name: Loop, level: number): void => {
  const current = loops.get(name);
  if (current) {
    if (level === 0) {
      current.stop();
      loops.delete(name);
    } else current.set(level);
    return;
  }
  const output = level === 0 ? null : programOutput();
  if (!output) return;
  const { audio, out } = output;
  const gain = audio.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(level, audio.currentTime, 0.03);
  gain.connect(out);
  const sources = makers[name](audio, gain);
  sources.forEach((source) => source.start());
  loops.set(name, {
    set: (next) => gain.gain.setTargetAtTime(next, audio.currentTime, 0.05),
    stop: () => {
      gain.gain.setTargetAtTime(0, audio.currentTime, 0.06);
      sources.forEach((source) => source.stop(audio.currentTime + 0.4));
      sources[0].onended = () => gain.disconnect();
    },
  });
};

export const silence = (): void => (['saw', 'flame', 'termites'] as const).forEach((name) => setLoop(name, 0));
