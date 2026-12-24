/** Le premier morceau de la liste : une voix annonce Zicamp, une marmotte siffle, la montagne répond. */
import { RATE, strike, Synth } from '../demo/synth';

const SECONDS = 4.6;
/** Le cri part à cet instant. */
const WHISTLE = 1.25;

/** Ce que fait la bouche à chaque son de « Zicamp » : début, fin, puis trois résonances et leur force. */
const MOUTH: [from: number, to: number, formants: [frequency: number, level: number][]][] = [
  // « zi »
  [0.06, 0.3, [[280, 1.1], [2250, 0.5], [3000, 0.3]]],
  // « camp », la bouche ouverte et le nez dedans
  [0.4, 0.86, [[620, 1.1], [1050, 0.8], [2500, 0.12]]],
];
const VOICE = 118;

const speak = (synth: Synth): void => {
  // Un robot de 2005 : une note, sa quinte et un peu de dent de scie.
  for (const [from, to, formants] of MOUTH) {
    for (const [frequency, level] of formants) {
      synth.tone({
        at: from,
        seconds: to - from + 0.08,
        parts: [[VOICE, 1, -0.15], [VOICE * 1.006, 0.8, 0.15], [VOICE * 1.5, 0.35]],
        level: (age) => level * 0.5 * Math.min(1, age / 0.03, Math.max(0, (to - from + 0.08 - age) / 0.08)),
        bend: (age) => 1 + 0.05 * Math.sin(age * 9),
        band: frequency,
        resonance: 7,
        room: 0.25,
      });
    }
  }
  // Le « z » qui grésille, puis le « c » qui claque.
  synth.hiss({ at: 0, seconds: 0.13, type: 'high', from: 4200, to_: 5200, level: (age) => 0.16 * Math.min(1, age / 0.03, (0.13 - age) / 0.04) });
  synth.hiss({ at: 0.35, seconds: 0.05, type: 'band', from: 1900, to_: 1500, level: strike(0.9, 0.05), resonance: 2 });
};

/** Un coup de sifflet bref, qui monte à peine puis tombe. */
const whistle = (synth: Synth, at: number, level: number): void => {
  synth.tone({
    at,
    seconds: 0.34,
    parts: [[2750, 1, 0, 'sine'], [5500, 0.12, 0, 'sine']],
    level: (age) => level * Math.min(1, age / 0.012, Math.max(0, (0.34 - age) / 0.12)),
    bend: (age) => 1 + 0.07 * Math.sin(Math.min(1, age / 0.1) * Math.PI * 0.5) - 0.22 * Math.max(0, age - 0.14),
  });
};

/** Le morceau, prêt à jouer. */
export const marmot = (audio: BaseAudioContext): AudioBuffer => {
  const synth = new Synth(SECONDS);
  speak(synth);
  whistle(synth, WHISTLE, 0.5);
  // La vallée renvoie le cri trois fois, de plus en plus loin et de moins en moins fort.
  [[0.62, 0.17], [1.3, 0.09], [2.05, 0.045]].forEach(([late, level]) => whistle(synth, WHISTLE + late, level));
  const buffer = audio.createBuffer(2, synth.length, RATE);
  synth.music.forEach((side, channel) => {
    const samples = buffer.getChannelData(channel);
    const hiss = synth.drums[channel];
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.tanh(side[index] + hiss[index]);
  });
  return buffer;
};
export const MARMOT_SECONDS = SECONDS;
