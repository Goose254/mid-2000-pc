/**
 * Sons du système. Ceux de Windows XP appartiennent à Microsoft : seul celui du
 * démarrage est dans le dépôt, les autres sont recomposés ici, note par note,
 * avec la Web Audio API.
 */
import StartupSound from '@/assets/sounds/windows-xp-startup.mp3';
import { masterBalance, masterVolume, useSoundStore } from './soundStore';

/** Note : fréquence (Hz), début et durée (s), force (0 à 1), forme d'onde. */
interface Note {
  frequency: number;
  at: number;
  length: number;
  gain: number;
  wave?: OscillatorType;
}

const chord = (frequencies: number[], at: number, length: number, gain: number): Note[] =>
  frequencies.map((frequency) => ({ frequency, at, length, gain: gain / frequencies.length }));

const SOUNDS = {
  /** Information, question. */
  ding: chord([1046, 2093, 3140], 0, 0.7, 0.5),
  /** Avertissement. */
  exclamation: [...chord([392, 784], 0, 0.35, 0.6), ...chord([523, 1046], 0.13, 0.6, 0.6)],
  /** Erreur. */
  error: [...chord([330, 415, 494], 0, 0.5, 0.8), ...chord([165, 208], 0, 0.6, 0.5)],
  /** Dossier ouvert : le petit clic de l'Explorateur. */
  navigate: [{ frequency: 1900, at: 0, length: 0.025, gain: 0.18, wave: 'square' as const }],
  /** Corbeille vidée. */
  recycle: [0, 0.06, 0.11, 0.17, 0.24].map((at, index) => ({
    frequency: 2400 - index * 330,
    at,
    length: 0.07,
    gain: 0.16,
    wave: 'sawtooth' as const,
  })),
  /** Fermeture de session : l'accord redescend. */
  logoff: [
    ...chord([622, 932], 0, 0.9, 0.5),
    ...chord([466, 698], 0.28, 0.9, 0.5),
    ...chord([311, 466, 622], 0.6, 1.5, 0.7),
  ],
  /** Zone de notification. */
  balloon: chord([1568, 2349], 0, 0.3, 0.3),
};

export type SoundName = keyof typeof SOUNDS | 'startup';

export const SOUND_NAMES: SoundName[] = ['startup', 'logoff', 'ding', 'exclamation', 'error', 'navigate', 'recycle', 'balloon'];

let context: AudioContext | null = null;

/** Contexte audio partagé. Le navigateur le laisse muet tant que la page n'a pas été touchée. */
export const getAudioContext = (): AudioContext | null => {
  if (typeof AudioContext === 'undefined') return null;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume().catch(() => undefined);
  return context;
};

/** Joue un fichier au volume du système ; un refus du navigateur est sans conséquence. */
export const playFile = (source: string): HTMLAudioElement => {
  const audio = new Audio(source);
  audio.volume = masterVolume();
  audio.play().catch(() => undefined);
  return audio;
};

const scheduleNotes = (audio: BaseAudioContext, output: AudioNode, notes: Note[], start: number): void => {
  for (const { frequency, at, length, gain, wave = 'sine' } of notes) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    // Attaque franche puis extinction, comme une note frappée.
    envelope.gain.setValueAtTime(0, start + at);
    envelope.gain.linearRampToValueAtTime(gain, start + at + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + at + length);
    oscillator.connect(envelope).connect(output);
    oscillator.start(start + at);
    oscillator.stop(start + at + length);
  }
};

const notesLength = (notes: Note[]): number => Math.max(...notes.map(({ at, length }) => at + length));

const playNotes = (notes: Note[]): void => {
  const audio = getAudioContext();
  if (!audio) return;
  const master = audio.createGain();
  master.gain.value = masterVolume() * 0.5;
  const panner = audio.createStereoPanner();
  panner.pan.value = masterBalance();
  master.connect(panner).connect(audio.destination);
  scheduleNotes(audio, master, notes, audio.currentTime);
  setTimeout(() => panner.disconnect(), (notesLength(notes) + 0.2) * 1000);
};

export const STARTUP_SOUND = StartupSound;

/** Un son du système dans un tampon, pour le Lecteur Windows Media. */
export const renderNotes = (name: Exclude<SoundName, 'startup'>): Promise<AudioBuffer> => {
  const notes = SOUNDS[name];
  const audio = new OfflineAudioContext(1, Math.ceil((notesLength(notes) + 0.1) * 44100), 44100);
  scheduleNotes(audio, audio.destination, notes, 0);
  return audio.startRendering();
};

/** Émis à chaque son du système, même coupé : la « sentinelle sonore » le montre. */
export const SOUND_EVENT = 'mid2000:sound';

/** Joue un son du système, sauf si l'utilisateur a choisi « Aucun son ». */
export const playSound = (name: SoundName): void => {
  if (typeof window !== 'undefined' && name !== 'navigate') window.dispatchEvent(new Event(SOUND_EVENT));
  if (useSoundStore.getState().settings.scheme === 'none' || masterVolume() === 0) return;
  if (name === 'startup') playFile(StartupSound);
  else playNotes(SOUNDS[name]);
};
