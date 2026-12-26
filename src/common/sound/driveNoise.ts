/**
 * Bruits mécaniques de la façade, calculés : la disquette qui gratte et qui
 * ressort, le CD qui s'élance, le tiroir, le bouton. Comme le ventilateur, ils
 * n'obéissent pas au volume de Windows mais au réglage des bruits de l'ordinateur.
 */
import { machineOutput } from '../machine/output';

export type DriveNoise = 'floppy' | 'floppyOut' | 'disc' | 'tray' | 'button';

const LENGTH: Record<DriveNoise, number> = { floppy: 1.4, floppyOut: 0.22, disc: 1.8, tray: 0.9, button: 0.2 };
const LEVEL = 0.245;

/** Un ressort ou un ergot qui claque à l'instant `at`. */
const snap = (time: number, at: number, pitch: number, noise: number): number =>
  time < at ? 0 : Math.min(1, (time - at) / 0.0005) * (noise * 2.2 * Math.exp(-(time - at) / 0.004) + 0.5 * Math.sin(2 * Math.PI * pitch * (time - at)) * Math.exp(-(time - at) / 0.009));

/** Amplitude à l'instant `time`, à partir d'un bruit blanc déjà adouci. */
const SHAPES: Record<DriveNoise, (time: number, noise: number) => number> = {
  // Le moteur ronronne pendant que la tête change de piste, une dizaine de fois par seconde.
  floppy: (time, noise) => {
    const step = (time * 11) % 1;
    return 0.12 * Math.sin(2 * Math.PI * 62 * time) + (step < 0.3 ? noise * 0.9 + 0.35 * Math.sin(2 * Math.PI * 190 * time) : 0) * (1 - step);
  },
  disc: (time, noise) => {
    const speed = Math.min(1, time / 1.1);
    return (noise * 0.55 + 0.1 * Math.sin(2 * Math.PI * (60 * time + 110 * time * speed))) * speed * Math.min(1, (LENGTH.disc - time) * 2);
  },
  tray: (time, noise) => (time > 0.78 ? noise * 1.4 : 0.14 * Math.sin(2 * Math.PI * (150 + 40 * time) * time) + noise * 0.12),
  // Le bouton chasse la disquette, qui bute au bord de la fente.
  floppyOut: (time, noise) => snap(time, 0.002, 310, noise) + 0.8 * snap(time, 0.075, 190, noise),
  // On l'enfonce, on le relâche.
  button: (time, noise) => 0.7 * snap(time, 0.002, 420, noise) + 0.45 * snap(time, 0.105, 560, noise),
};

type Shape = (time: number, noise: number) => number;

const draw = (length: number, shape: Shape, sampleRate: number): Float32Array => {
  const samples = new Float32Array(Math.max(1, Math.round(length * sampleRate)));
  let soft = 0;
  for (let index = 0; index < samples.length; index++) {
    soft += (Math.random() * 2 - 1 - soft) * 0.18;
    // Le son entre et sort en douceur : rien ne claque aux bords.
    const edge = Math.min(1, index / sampleRate / 0.0005, (samples.length - 1 - index) / sampleRate / 0.002);
    samples[index] = shape(index / sampleRate, soft) * edge;
  }
  return samples;
};

/** Un bruit, échantillon par échantillon, tel qu'il part vers la sortie au niveau d'origine. */
export const driveSamples = (name: DriveNoise, sampleRate: number): Float32Array => draw(LENGTH[name], SHAPES[name], sampleRate).map((sample) => sample * LEVEL);

const play = (length: number, shape: Shape): void => {
  const output = machineOutput();
  if (!output) return;
  const { audio, out } = output;
  const samples = draw(length, shape, audio.sampleRate);
  const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
  buffer.copyToChannel(samples, 0);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const gain = audio.createGain();
  gain.gain.value = LEVEL;
  source.connect(gain).connect(out);
  source.onended = () => gain.disconnect();
  source.start();
};

export const playDriveNoise = (name: DriveNoise): void => play(LENGTH[name], SHAPES[name]);

/** La tête du lecteur de disquettes avance de tant de pistes en tant de secondes : un claquement par piste, sur le ronron du moteur. */
export const playHeadSteps = (tracks: number, seconds: number): void => {
  const step = seconds / tracks;
  play(seconds + 0.05, (time, noise) => {
    const since = time < seconds ? time % step : 1;
    return 0.12 * Math.sin(2 * Math.PI * 62 * time) * Math.min(1, (seconds + 0.05 - time) * 20) + (noise * 1.1 + 0.35 * Math.sin(2 * Math.PI * 190 * time)) * Math.exp(-since * 90);
  });
};
