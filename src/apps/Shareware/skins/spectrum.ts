/** Ce que l'on entend, en chiffres, pour les barres, les vagues et le linge. */
import { analyserOf, useZicamp } from './player';

const [LOWEST, HIGHEST] = [45, 15000];
const FRESH_MS = 7;

let bins = new Uint8Array(1024);
let wave = new Uint8Array(2048);
let readAt = -Infinity;

const read = (): AnalyserNode | null => {
  const analyser = analyserOf();
  const now = performance.now();
  if (analyser && now - readAt > FRESH_MS) {
    readAt = now;
    if (bins.length !== analyser.frequencyBinCount) [bins, wave] = [new Uint8Array(analyser.frequencyBinCount), new Uint8Array(analyser.fftSize)];
    analyser.getByteFrequencyData(bins);
    analyser.getByteTimeDomainData(wave);
  }
  return analyser;
};

/** Force de `count` bandes, des graves aux aigus, de 0 à 1. */
export const levels = (count: number): number[] => {
  const analyser = read();
  if (!analyser || useZicamp.getState().status !== 'playing') return Array<number>(count).fill(0);
  const width = analyser.context.sampleRate / 2 / bins.length;
  return Array.from({ length: count }, (_, index) => {
    const edge = (step: number) => (LOWEST * (HIGHEST / LOWEST) ** (step / count)) / width;
    const [from, to] = [Math.floor(edge(index)), Math.max(Math.floor(edge(index)) + 1, Math.ceil(edge(index + 1)))];
    let most = 0;
    for (let bin = from; bin < to && bin < bins.length; bin += 1) most = Math.max(most, bins[bin]);
    // Les aigus sont toujours plus faibles : on les aide un peu.
    return Math.min(1, (most / 255) ** 1.7 * (0.85 + (0.6 * index) / count));
  });
};

/** La forme de l'onde, de -1 à 1, en `count` points. */
export const waveform = (count: number): number[] => {
  const analyser = read();
  if (!analyser || useZicamp.getState().status !== 'playing') return Array<number>(count).fill(0);
  return Array.from({ length: count }, (_, index) => wave[Math.floor((index / count) * wave.length * 0.5)] / 128 - 1);
};

/** Coup de grosse caisse : la force des graves. */
export const bass = (): number => {
  const [first, second] = levels(12);
  return Math.max(first, second);
};
