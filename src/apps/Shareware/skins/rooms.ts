/** L'égaliseur de Zicamp, et les endroits d'où l'on peut écouter la musique. */
import { noiseBuffer } from '../sound';

/** Fréquence de chaque curseur, en Hz. */
export const BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];
export const MAX_GAIN = 12;

type Room = 'car' | 'phone' | 'wall' | 'bathroom';

/** Réglage tout prêt : préampli, curseurs en décibels, et l'endroit. */
interface Preset {
  preamp: number;
  bands: number[];
  room?: Room;
}
export const PRESET_IDS = ['flat', 'boom', 'car', 'phone', 'wall', 'bathroom'] as const;
export type PresetId = (typeof PRESET_IDS)[number];
export const PRESETS: Record<PresetId, Preset> = {
  flat: { preamp: 0, bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  boom: { preamp: -5, bands: [12, 10, 6, 1, -2, -1, 1, 4, 5, 5] },
  car: { preamp: -7, bands: [12, 12, 5, -3, -5, 1, 6, 9, 9, 9], room: 'car' },
  phone: { preamp: 0, bands: [-12, -12, -4, 3, 6, 3, -10, -12, -12, -12], room: 'phone' },
  wall: { preamp: 2, bands: [9, 4, -8, -12, -12, -12, -12, -12, -12, -12], room: 'wall' },
  bathroom: { preamp: -3, bands: [-5, -2, 1, 3, 3, 2, 1, 1, 0, 0], room: 'bathroom' },
};

/** Un morceau de la chaîne du son : par où il entre, par où il sort. */
export interface Link {
  input: AudioNode;
  output: AudioNode;
  dispose?: () => void;
}

const filter = (audio: AudioContext, type: BiquadFilterType, frequency: number, { q = 0.7, gain = 0 } = {}): BiquadFilterNode => {
  const node = audio.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  node.gain.value = gain;
  return node;
};
const amp = (audio: AudioContext, level: number): GainNode => {
  const node = audio.createGain();
  node.gain.value = level;
  return node;
};
/** Écrase les crêtes, comme un haut-parleur trop petit. */
const crush = (audio: AudioContext, drive: number): WaveShaperNode => {
  const node = audio.createWaveShaper();
  node.curve = Float32Array.from({ length: 1025 }, (_, index) => Math.tanh((index / 512 - 1) * drive) / Math.tanh(drive));
  return node;
};
const chain = (...nodes: AudioNode[]): Link => {
  nodes.reduce((from, to) => from.connect(to));
  return { input: nodes[0], output: nodes[nodes.length - 1] };
};

/** Le carrelage renvoie tout, plusieurs fois, et vite. */
const tiles = (audio: AudioContext): AudioBuffer => {
  const seconds = 1.1;
  const buffer = audio.createBuffer(2, Math.round(audio.sampleRate * seconds), audio.sampleRate);
  [0, 1].forEach((side) => {
    const samples = buffer.getChannelData(side);
    for (let index = 0; index < samples.length; index += 1) {
      const age = index / audio.sampleRate;
      samples[index] = (Math.random() * 2 - 1) * Math.exp(-6.2 * age) * Math.min(1, age * 60) * 0.5;
    }
    [0.007, 0.013, 0.019, 0.029, 0.041].forEach((delay, echo) => (samples[Math.round((delay + side * 0.0017) * audio.sampleRate)] += 0.75 ** echo));
  });
  return buffer;
};

const ROOMS: Record<Room, (audio: AudioContext) => Link> = {
  /** Le coffre d'une Saxo : les basses saturent, et la plaque d'immatriculation vibre avec elles. */
  car: (audio) => {
    const { input, output } = chain(amp(audio, 1), crush(audio, 1.9), amp(audio, 0.8));
    const [low, bend, rattle, plate, noise] = [filter(audio, 'lowpass', 90), audio.createWaveShaper(), amp(audio, 0), filter(audio, 'bandpass', 1900, { q: 6 }), audio.createBufferSource()];
    bend.curve = Float32Array.from({ length: 257 }, (_, index) => Math.max(0, Math.abs(index / 128 - 1) - 0.22) * 0.5);
    noise.buffer = noiseBuffer(audio);
    noise.loop = true;
    noise.start();
    input.connect(low).connect(bend).connect(rattle.gain);
    noise.connect(plate).connect(rattle).connect(output);
    return { input, output, dispose: () => noise.stop() };
  },
  phone: (audio) => chain(filter(audio, 'highpass', 420), filter(audio, 'highpass', 420), filter(audio, 'lowpass', 2900), filter(audio, 'lowpass', 2900), crush(audio, 3), amp(audio, 0.7)),
  wall: (audio) => chain(filter(audio, 'lowpass', 190, { q: 1.1 }), filter(audio, 'lowpass', 260), filter(audio, 'peaking', 85, { q: 1.4, gain: 6 }), amp(audio, 0.95)),
  bathroom: (audio) => {
    const [input, output, echo] = [amp(audio, 1), amp(audio, 1), audio.createConvolver()];
    echo.buffer = tiles(audio);
    input.connect(amp(audio, 0.55)).connect(output);
    input.connect(echo).connect(amp(audio, 0.55)).connect(output);
    return { input, output };
  },
};

/** L'endroit choisi, ou un simple fil. */
export const buildRoom = (audio: AudioContext, preset: PresetId | null): Link => {
  const room = preset && PRESETS[preset].room;
  return room ? ROOMS[room](audio) : chain(amp(audio, 1));
};

export const buildBands = (audio: AudioContext): BiquadFilterNode[] =>
  BANDS.map((frequency, index) => filter(audio, index === 0 ? 'lowshelf' : index === BANDS.length - 1 ? 'highshelf' : 'peaking', frequency, { q: 1.1 }));

export const fromDecibels = (value: number): number => 10 ** (value / 20);
