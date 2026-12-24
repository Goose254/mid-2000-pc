/** Sons de Windows XP : les fichiers d'origine, joués aux mêmes événements. */
import { masterBalance, masterVolume, useSoundStore } from './soundStore';

const FILES = Object.fromEntries(
  Object.entries(import.meta.glob<string>('/src/assets/sounds/*.{wav,mp3}', { eager: true, query: '?url', import: 'default' })).map(
    ([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url],
  ),
);

/** Événements du modèle « Windows par défaut » et leur son ; `null` : aucun, comme dans Windows XP. */
export const EVENT_SOUNDS = {
  maximize: null,
  lowBattery: 'battery-low',
  criticalBattery: 'battery-critical',
  error: 'critical-stop',
  asterisk: 'error',
  mail: 'notify',
  menuCommand: null,
  deviceConnect: 'hardware-insert',
  deviceDisconnect: 'hardware-remove',
  informationBar: 'information-bar',
  startup: 'startup',
  programError: null,
  exclamation: 'exclamation',
  popupBlocked: 'pop-up-blocked',
  logoff: 'logoff',
  closeProgram: null,
  print: null,
  deviceFail: 'hardware-fail',
  menuPopup: null,
  restoreDown: null,
  restoreUp: null,
  balloon: 'balloon',
  openProgram: null,
  logon: 'logon',
  question: null,
  shutdown: 'shutdown',
  minimize: null,
  ding: 'ding',
  navigate: 'start',
  recycle: 'recycle',
} as const;

/** Sons des programmes, absents du panneau de configuration. */
const PROGRAM_SOUNDS = {
  messengerAlert: 'messenger-alert',
  messengerEmail: 'messenger-email',
  messengerMessage: 'messenger-message',
  messengerOnline: 'messenger-online',
} as const;

const SOUNDS: Record<string, string | null> = { ...EVENT_SOUNDS, ...PROGRAM_SOUNDS };

export type SoundEvent = keyof typeof EVENT_SOUNDS;
export type SoundName = SoundEvent | keyof typeof PROGRAM_SOUNDS;

export const SOUND_EVENTS = Object.keys(EVENT_SOUNDS) as SoundEvent[];

/** Adresse d'un son, par son événement ou par le nom de son fichier (`builtin:<nom>` du disque virtuel). */
export const soundFile = (name: string): string | null => FILES[SOUNDS[name] ?? name] ?? null;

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

/** Sons déjà décodés : le clic de l'Explorateur doit partir sans attendre. */
const buffers = new Map<string, Promise<AudioBuffer>>();

const load = (audio: BaseAudioContext, source: string): Promise<AudioBuffer> => {
  let buffer = buffers.get(source);
  if (!buffer) {
    buffer = fetch(source).then(async (response) => audio.decodeAudioData(await response.arrayBuffer()));
    buffer.catch(() => buffers.delete(source));
    buffers.set(source, buffer);
  }
  return buffer;
};

const playBuffer = async (source: string): Promise<void> => {
  const audio = getAudioContext();
  if (!audio) return;
  const buffer = await load(audio, source);
  const node = audio.createBufferSource();
  const master = audio.createGain();
  const panner = audio.createStereoPanner();
  node.buffer = buffer;
  master.gain.value = masterVolume();
  panner.pan.value = masterBalance();
  // Graves et aigus de « Contrôles avancés », à 12 dB au plus.
  const [bass, treble] = (['bass', 'treble'] as const).map((band) => {
    const filter = audio.createBiquadFilter();
    filter.type = band === 'bass' ? 'lowshelf' : 'highshelf';
    filter.frequency.value = band === 'bass' ? 250 : 3000;
    filter.gain.value = useSoundStore.getState().settings.tone[band] * 12;
    return filter;
  });
  node.connect(bass).connect(treble).connect(master).connect(panner).connect(audio.destination);
  node.onended = () => panner.disconnect();
  node.start();
};

/** Émis à chaque son du système, même coupé : la « sentinelle sonore » le montre. */
export const SOUND_EVENT = 'mid2000:sound';

/** Joue un son du système, sauf si l'utilisateur a choisi « Aucun son ». */
export const playSound = (name: SoundName): void => {
  const source = soundFile(name);
  if (!source || SOUNDS[name] === null) return;
  if (typeof window !== 'undefined' && name !== 'navigate') window.dispatchEvent(new Event(SOUND_EVENT));
  if (useSoundStore.getState().settings.scheme === 'none' || masterVolume() === 0) return;
  // Au démarrage, la page n'a pas encore été touchée : seul un élément audio peut être autorisé à jouer.
  if (name === 'startup') playFile(source);
  else playBuffer(source).catch(() => undefined);
};

/** L'ordinateur vient de démarrer : la première session s'ouvre sur « Démarrage de Windows », les suivantes sur « Ouverture de session ». */
let isFreshBoot = true;

export const playWelcome = (): void => {
  playSound(isFreshBoot ? 'startup' : 'logon');
  isFreshBoot = false;
};

export const playGoodbye = (variant: 'logoff' | 'shutdown'): void => {
  playSound(variant);
  if (variant === 'shutdown') isFreshBoot = true;
};
