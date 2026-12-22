/** Bruitages et musique de « Gros Temps », entièrement synthétisés : aucun fichier. */
import { getAudioContext } from '@/common/sound/playSound';
import { masterBalance, masterVolume } from '@/common/sound/soundStore';
import type { SoundName } from './game';

/** « Le Quart de minuit », air original à six-huit : hauteur en demi-tons depuis le la, durée en croches ; `null` se tait. */
const MELODY: [number | null, number][] = [
  [0, 2], [3, 1], [7, 2], [5, 1], [3, 1], [2, 1], [3, 1], [0, 3],
  [-2, 2], [2, 1], [5, 2], [3, 1], [2, 1], [0, 1], [-2, 1], [-5, 3],
  [0, 2], [3, 1], [7, 2], [10, 1], [8, 1], [7, 1], [5, 1], [7, 3],
  [5, 1], [3, 1], [2, 1], [3, 2], [-2, 1], [0, 3], [null, 3],
  [12, 2], [10, 1], [7, 2], [8, 1], [10, 1], [8, 1], [7, 1], [5, 3],
  [8, 2], [7, 1], [3, 2], [5, 1], [7, 1], [5, 1], [3, 1], [2, 3],
  [3, 2], [5, 1], [7, 2], [3, 1], [5, 1], [2, 1], [-2, 1], [0, 3],
  [2, 1], [3, 1], [-1, 1], [0, 3], [null, 6],
];
/** Basse, une note par mesure de six croches. */
const BASS = [0, 0, -2, -5, 0, 3, -2, 0, 3, 5, -4, -5, -4, -2, -5, 0];
const EIGHTH = 0.19;
const BASE = 220;
const pitch = (semitones: number): number => BASE * 2 ** (semitones / 12);

/** Quand jouer chaque note, en croches depuis le début. */
const NOTES = (() => {
  let at = 0;
  const notes: { at: number; semitones: number; length: number }[] = [];
  for (const [semitones, length] of MELODY) {
    if (semitones !== null) notes.push({ at, semitones, length });
    at += length;
  }
  BASS.forEach((semitones, bar) => notes.push({ at: bar * 6, semitones: semitones - 24, length: 5 }));
  return { list: notes.sort((a, b) => a.at - b.at), length: Math.max(at, BASS.length * 6) };
})();

export class HeavyWeatherSound {
  hasSounds = true;
  hasMusic = true;
  private readonly context = getAudioContext();
  private readonly output: GainNode | null = null;
  private readonly panner: StereoPannerNode | null = null;
  private readonly noise: AudioBuffer | null = null;
  private lastWall = 0;
  private nextNote = 0;
  /** Heure de la première croche du tour en cours ; 0 : à recaler. */
  private loopStart = 0;

  constructor() {
    const { context } = this;
    if (!context) return;
    this.output = context.createGain();
    this.panner = context.createStereoPanner();
    this.output.connect(this.panner).connect(context.destination);
    this.noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  }

  close(): void {
    this.panner?.disconnect();
  }

  /** Pause : la mélodie reprendra où elle en était, les notes déjà lancées s'éteignent. */
  silence(): void {
    this.loopStart = 0;
    this.output?.gain.setTargetAtTime(0, this.context!.currentTime, 0.03);
  }

  /** À chaque image : suit le volume du système et prépare les notes du prochain dixième de seconde. */
  update(): void {
    const { context, output, panner } = this;
    if (!context || !output || !panner) return;
    output.gain.setTargetAtTime(masterVolume(), context.currentTime, 0.02);
    panner.pan.value = masterBalance();
    if (!this.hasMusic || context.state !== 'running') {
      this.loopStart = 0;
      return;
    }
    const now = context.currentTime;
    if (this.loopStart === 0) this.loopStart = now + 0.05 - NOTES.list[this.nextNote].at * EIGHTH;
    for (;;) {
      const note = NOTES.list[this.nextNote];
      const start = this.loopStart + note.at * EIGHTH;
      if (start > now + 0.12) return;
      const isBass = note.semitones < -12;
      this.tone(pitch(note.semitones), isBass ? 'triangle' : 'square', note.length * EIGHTH * 0.95, isBass ? 0.09 : 0.022, undefined, Math.max(0, start - now));
      this.nextNote += 1;
      if (this.nextNote < NOTES.list.length) continue;
      this.nextNote = 0;
      this.loopStart += NOTES.length * EIGHTH;
    }
  }

  private tone(frequency: number, type: OscillatorType, seconds: number, volume: number, slideTo?: number, delay = 0): void {
    const { context, output } = this;
    if (!context || !output) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(output);
    oscillator.onended = () => gain.disconnect();
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  private hiss(seconds: number, frequency: number, volume: number, slideTo = frequency): void {
    const { context, output, noise } = this;
    if (!context || !output || !noise) return;
    const start = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, start);
    filter.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(output);
    source.onended = () => gain.disconnect();
    source.start(start);
    source.stop(start + seconds);
  }

  /** Cloche : partiels désaccordés, comme le bronze. */
  private bell(frequency: number, volume: number, seconds = 0.9): void {
    this.tone(frequency, 'sine', seconds, volume);
    this.tone(frequency * 2.76, 'sine', seconds * 0.5, volume * 0.45);
    this.tone(frequency * 5.4, 'sine', seconds * 0.2, volume * 0.25);
  }

  private arpeggio(notes: number[], type: OscillatorType, step: number, volume: number): void {
    notes.forEach((semitones, index) => this.tone(pitch(semitones), type, step * 2.4, volume, undefined, index * step));
  }

  readonly play = (sound: SoundName, strength = 1): void => {
    if (!this.hasSounds || !this.context || this.context.state !== 'running') return;
    switch (sound) {
      case 'bell': return this.bell([520, 620, 440][strength], 0.2);
      case 'sling': return this.hiss(0.09, 900, 0.5, 300);
      case 'drum': return this.bell(170, 0.3, 0.3);
      case 'horn': return this.tone(strength ? 98 : 82, 'sawtooth', 0.7, 0.16, strength ? 92 : 78);
      case 'flag': return this.tone(pitch(12 + strength * 4), 'triangle', 0.25, 0.2);
      case 'click': return this.tone(900, 'square', 0.04, 0.06);
      case 'spin': return this.tone(1300, 'square', 0.025, 0.05, 800);
      case 'ramp': return this.arpeggio(strength ? [7, 10, 12, 15] : [3, 7, 10, 12], 'triangle', 0.08, 0.16);
      case 'cave': return this.tone(260, 'sine', 0.5, 0.3, 70);
      case 'maelstrom': return this.hiss(1.1, 1600, 0.5, 120);
      case 'launch': return this.hiss(0.25, 300 + 500 * strength, 0.5, 1800);
      case 'flipper': return this.hiss(0.05, 380, 0.7 * strength);
      case 'drain': return this.hiss(0.8, 700, 0.5, 90);
      case 'rescue': return this.arpeggio([0, 3, 7, 12, 7, 12, 15], 'square', 0.1, 0.07);
      case 'extra': return this.arpeggio([12, 16, 19, 24], 'triangle', 0.12, 0.2);
      case 'tilt': return this.tone(140, 'sawtooth', 1.2, 0.25, 40);
      case 'jackpot': return this.arpeggio([0, 7, 12, 19, 24, 19, 24], 'square', 0.06, 0.07);
      case 'bonus': return this.arpeggio([0, 2, 3, 5, 7, 10, 12], 'triangle', 0.13, 0.15);
      case 'over': return this.arpeggio([12, 10, 7, 3, 2, 0], 'triangle', 0.22, 0.18);
      case 'wall': {
        // Une bille qui longe le fronton ne crépite pas.
        const now = this.context.currentTime;
        if (now - this.lastWall < 0.06) return;
        this.lastWall = now;
        return this.hiss(0.04, 1500, 0.04 * strength);
      }
    }
  };
}
