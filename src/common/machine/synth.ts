/**
 * Les bruits de la machine, calculés. Tout part d'un `BaseAudioContext` : le même
 * code sert à la page et aux mesures hors ligne.
 */
import { Crackle, FRAME, PULSE } from './crackle';
import type { HeadMove } from './disk';
import { MachineProfile, WEAR } from './profile';

const TAU = 2 * Math.PI;

const makeBuffer = (audio: BaseAudioContext, seconds: number, shape: (time: number) => number): AudioBuffer => {
  const buffer = audio.createBuffer(1, Math.max(1, Math.round(seconds * audio.sampleRate)), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = shape(index / audio.sampleRate);
  return buffer;
};

const white = (): number => Math.random() * 2 - 1;

/** Entrée du plafond : aucun mélange de bruits ne dépasse la moitié du maximum. */
const CEILING = 0.5;

/** Sortie commune : le niveau choisi, puis un arrondi des crêtes qui ne touche pas aux petits sons. */
export const createBus = (audio: BaseAudioContext, out: AudioNode): GainNode => {
  const level = audio.createGain();
  const ceiling = audio.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, index) => CEILING * Math.tanh((index / 1024 - 1) / CEILING));
  level.connect(ceiling).connect(out);
  return level;
};

// --- Ce qui tourne ------------------------------------------------------------

export interface Bed {
  /** Suit les vitesses, de 0 à 1 ; `drift` fait vivre le son d'un pas à l'autre. */
  follow: (fan: number, platter: number, at: number, random?: () => number) => void;
  stop: (at: number) => void;
}

/** Niveau du souffle et du plateau à pleine vitesse. */
const FAN = 0.034;
const PLATTER = 0.0045;
/** Un ventilateur de 80 mm : tours par seconde à fond, et pales. */
const TURNS = 46;
const BLADES = 7;

/** Le jeu du roulement : un petit choc par tour, plus ou moins fort, parfois absent. */
const rattleBuffer = (audio: BaseAudioContext): AudioBuffer => {
  const length = 6.7;
  const knocks = Array.from({ length: Math.ceil(length * TURNS) + 1 }, () => (Math.random() < 0.2 ? 0 : 0.25 + 0.75 * Math.random() ** 2));
  return makeBuffer(audio, length, (time) => {
    const turn = time * TURNS;
    const since = (turn % 1) / TURNS;
    const fade = Math.min(1, since / 0.0006, (1 / TURNS - since) / 0.002);
    return knocks[Math.floor(turn)] * fade * Math.exp(-since / 0.004) * (Math.sin(TAU * 830 * since) * 0.6 + white() * 0.5);
  });
};

/** Lance le ventilateur et le plateau du disque, muets tant que `follow` ne leur a pas donné de vitesse. */
export const startBed = (audio: BaseAudioContext, out: AudioNode, profile: MachineProfile): Bed => {
  const wear = WEAR[profile];
  const sources: (AudioBufferSourceNode | OscillatorNode)[] = [];
  const bed = audio.createGain();
  bed.connect(out);
  const gate = (target: AudioNode = bed): GainNode => {
    const gain = audio.createGain();
    gain.gain.value = 0;
    gain.connect(target);
    return gain;
  };
  const filter = (type: BiquadFilterType, frequency: number, q: number, target: AudioNode): BiquadFilterNode => {
    const node = audio.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(target);
    return node;
  };
  const loop = (buffer: AudioBuffer, target: AudioNode, rate = 1): AudioBufferSourceNode => {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(target);
    source.start(0, Math.random() * buffer.duration);
    sources.push(source);
    return source;
  };
  const hum = (type: OscillatorType, target: AudioNode): OscillatorNode => {
    const oscillator = audio.createOscillator();
    oscillator.type = type;
    oscillator.connect(target);
    oscillator.start();
    sources.push(oscillator);
    return oscillator;
  };

  // Deux lectures du même bruit, à des vitesses sans rapport : le mélange ne se répète pas.
  const noise = makeBuffer(audio, 7.3, white);
  const breath = gate();
  const breathTone = filter('lowpass', 500, 0.4, filter('highpass', 110, 0.5, breath));
  loop(noise, breathTone);
  loop(noise, breathTone, 0.831);
  const blades = gate();
  const bladeTone = filter('bandpass', 200, 9, blades);
  loop(noise, bladeTone, 0.917);
  const whirr = gate();
  const whirrTone = hum('triangle', whirr);
  const rattle = gate();
  const rattling = wear.rattle > 0 ? loop(rattleBuffer(audio), rattle) : null;

  const spindle = gate();
  const hum1 = hum('sine', spindle);
  const overtone = gate(spindle);
  overtone.gain.value = 0.45;
  const hum2 = hum('sine', overtone);
  const hiss = gate(spindle);
  hiss.gain.value = 1.6;
  const hissTone = filter('bandpass', 2600, 1.2, hiss);
  loop(noise, hissTone, 0.871);

  return {
    follow: (fan, platter, at, random = Math.random) => {
      const to = (param: AudioParam, value: number, delay = 0.35) => param.setTargetAtTime(value, at, delay);
      const drift = (amount: number) => 1 + amount * (random() * 2 - 1);
      const push = fan ** 2.2 * FAN * wear.fan;
      const pass = Math.max(20, fan * TURNS * BLADES);
      to(breath.gain, push * drift(0.07));
      to(breathTone.frequency, 260 + 1500 * fan * drift(0.04));
      to(blades.gain, push * 1.7 * drift(0.12));
      to(bladeTone.frequency, pass);
      to(whirr.gain, push * (profile === 'worn' ? 0.13 : 0.05) * drift(0.2));
      to(whirrTone.frequency, pass * drift(0.003));
      if (rattling) {
        // Le cliquetis va et vient : le roulement trouve sa place, puis la reperd.
        to(rattle.gain, push * wear.rattle * 5 * Math.max(0.12, random()), 0.6);
        to(rattling.playbackRate, Math.max(0.05, fan));
      }
      to(spindle.gain, platter ** 2 * PLATTER * wear.platter * drift(0.05));
      to(hum1.frequency, Math.max(5, 120 * platter));
      to(hum2.frequency, Math.max(5, 240 * platter * (profile === 'worn' ? 1.008 : 1)));
      to(hissTone.frequency, 600 + 2000 * platter);
    },
    stop: (at) => {
      bed.gain.setTargetAtTime(0, at, 0.04);
      sources.forEach((source) => source.stop(at + 0.4));
      sources[0].onended = () => bed.disconnect();
    },
  };
};

// --- La tête du disque ----------------------------------------------------------

/** Niveau d'un grand déplacement de la tête. */
const HEAD = 0.12;
const STROKES = 7;
const MOVE_SECONDS = 0.05;

/** Un déplacement : la tête part, le bras résonne, elle freine et se pose. */
const moveBuffer = (audio: BaseAudioContext, stroke: number): AudioBuffer => {
  const landing = 0.0035 + 0.0085 * stroke;
  const body = 170 + 60 * Math.random();
  const arm = 1050 + 500 * Math.random();
  const force = 0.35 + 0.65 * stroke;
  const knock = (since: number, sharpness: number): number =>
    since < 0
      ? 0
      : Math.min(1, since / 0.0003) * (white() * Math.exp(-since / 0.0011) * sharpness + 0.5 * Math.sin(TAU * arm * since) * Math.exp(-since / 0.003));
  return makeBuffer(audio, MOVE_SECONDS, (time) => {
    const thump = Math.sin(TAU * body * time) * Math.exp(-time / 0.011) * 0.75 * force;
    return (knock(time, 0.55) * 0.7 + knock(time - landing, 0.8) * force + thump) * Math.min(1, (MOVE_SECONDS - time) / 0.01) * 0.7;
  });
};

const banks = new WeakMap<BaseAudioContext, AudioBuffer[]>();
const bankOf = (audio: BaseAudioContext): AudioBuffer[] => {
  let bank = banks.get(audio);
  if (!bank) {
    bank = Array.from({ length: STROKES }, (_, index) => moveBuffer(audio, index / (STROKES - 1)));
    banks.set(audio, bank);
  }
  return bank;
};

const playBuffer = (audio: BaseAudioContext, out: AudioNode, buffer: AudioBuffer, level: number, at: number, rate = 1): void => {
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.value = level;
  source.connect(gain).connect(out);
  source.onended = () => gain.disconnect();
  source.start(at);
};

export const playMoves = (audio: BaseAudioContext, out: AudioNode, moves: HeadMove[], profile: MachineProfile): void =>
  moves.forEach(({ at, stroke, level }) =>
    playBuffer(audio, out, bankOf(audio)[Math.round(stroke * (STROKES - 1))], HEAD * WEAR[profile].head * level, at, (profile === 'worn' ? 0.82 : 1) * (0.94 + 0.12 * Math.random()))
  );

/** La tête se range d'un coup, à l'arrêt, ou claque quand le disque est fatigué. */
export const playClunk = (audio: BaseAudioContext, out: AudioNode, level: number, at: number): void =>
  playBuffer(
    audio,
    out,
    makeBuffer(audio, 0.14, (time) => {
      const attack = Math.min(1, time / 0.0004) * Math.min(1, (0.14 - time) / 0.02);
      return attack * (Math.sin(TAU * 135 * time) * Math.exp(-time / 0.028) * 0.7 + Math.sin(TAU * 940 * time) * Math.exp(-time / 0.007) * 0.35 + white() * Math.exp(-time / 0.0016) * 0.5);
    }),
    0.16 * level,
    at
  );

// --- Le téléphone -----------------------------------------------------------------

const CRACKLE = 0.085;

/** Ce que l'amplificateur des enceintes retient de chaque paquet : son front, son creux, et un peu de ronflement. */
export const playCrackle = (audio: BaseAudioContext, out: AudioNode, { bursts, length }: Crackle, at: number): void => {
  let smooth = 0;
  let slow = 0;
  const speed = 1 - Math.exp((-TAU * 5200) / audio.sampleRate);
  const drag = 1 - Math.exp((-TAU * 160) / audio.sampleRate);
  const buffer = makeBuffer(audio, length + 0.03, (time) => {
    const burst = bursts.find((each) => time >= each.at && time < each.at + each.frames * FRAME);
    const inFrame = burst ? (time - burst.at) % FRAME : FRAME;
    const signal = burst && inFrame < PULSE ? burst.level * (0.92 + 0.08 * white()) : 0;
    smooth += (signal - smooth) * speed;
    slow += (smooth - slow) * drag;
    return (smooth - slow) * Math.min(1, (length + 0.03 - time) / 0.01);
  });
  playBuffer(audio, out, buffer, CRACKLE, at);
};
