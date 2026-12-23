/** Bruits mécaniques des lecteurs, calculés : la disquette qui gratte, le CD qui s'élance, le tiroir. */
import { getAudioContext } from './playSound';
import { masterVolume, useSoundStore } from './soundStore';

export type DriveNoise = 'floppy' | 'disc' | 'tray';

const LENGTH: Record<DriveNoise, number> = { floppy: 1.4, disc: 1.8, tray: 0.9 };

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
};

export const playDriveNoise = (name: DriveNoise): void => {
  const context = getAudioContext();
  const volume = masterVolume();
  if (!context || volume === 0 || useSoundStore.getState().settings.scheme === 'none') return;
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, Math.round(LENGTH[name] * sampleRate), sampleRate);
  const samples = buffer.getChannelData(0);
  let soft = 0;
  for (let index = 0; index < samples.length; index++) {
    soft += (Math.random() * 2 - 1 - soft) * 0.18;
    samples[index] = SHAPES[name](index / sampleRate, soft);
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.value = volume * 0.35;
  source.connect(gain).connect(context.destination);
  source.start();
};
