import { create } from 'zustand';

import { getAudioContext } from '@/common/sound/playSound';
import { masterBalance, masterVolume, useSoundStore } from '@/common/sound/soundStore';
import { readStored, writeStored } from '@/common/utils/storage';
import { loadTrack, Track } from './tracks';

const STORAGE_KEY = 'mid-2000-pc-media-player-v1';

export type PlayerStatus = 'stopped' | 'loading' | 'playing' | 'paused' | 'failed';

interface PlayerSettings {
  /** De 0 à 1, sous le volume principal de Windows. */
  volume: number;
  isMuted: boolean;
  isShuffled: boolean;
  isRepeated: boolean;
  visualization: number;
  showsPlaylist: boolean;
  /** Barre de titre et menus affichés, au lieu de la seule coque du lecteur. */
  showsMenuBar: boolean;
}

interface PlayerState {
  tracks: Track[];
  index: number;
  status: PlayerStatus;
  settings: PlayerSettings;
  /** Remplace la liste de lecture. */
  setTracks: (tracks: Track[], index?: number) => void;
  addTracks: (tracks: Track[]) => void;
  removeTrack: (index: number) => void;
  play: (index?: number) => void;
  pause: () => void;
  stop: () => void;
  /** Morceau suivant (1) ou précédent (-1). */
  step: (offset: 1 | -1) => void;
  seek: (seconds: number) => void;
  change: (settings: Partial<PlayerSettings>) => void;
}

/** Chaîne audio du morceau en cours ; l'affichage la lit image par image. */
const engine = {
  source: null as AudioBufferSourceNode | null,
  gain: null as GainNode | null,
  panner: null as StereoPannerNode | null,
  analyser: null as AnalyserNode | null,
  buffer: null as AudioBuffer | null,
  /** Position au départ de la lecture, et heure de ce départ. */
  offset: 0,
  startedAt: 0,
  /** Numéro de la dernière demande : un chargement dépassé est ignoré. */
  request: 0,
};

export const getAnalyser = (): AnalyserNode | null => engine.analyser;

export const getPosition = (): number => {
  const context = engine.source && getAudioContext();
  const position = context ? engine.offset + context.currentTime - engine.startedAt : engine.offset;
  return Math.min(position, getDuration());
};

export const getDuration = (): number => engine.buffer?.duration ?? 0;

const silence = (): void => {
  if (!engine.source) return;
  engine.source.onended = null;
  engine.source.stop();
  engine.source.disconnect();
  engine.source = null;
};

export const usePlayerStore = create<PlayerState>((set, get) => {
  const applyVolume = () => {
    const { volume, isMuted } = get().settings;
    if (engine.gain) engine.gain.gain.value = isMuted ? 0 : volume * masterVolume();
    if (engine.panner) engine.panner.pan.value = masterBalance();
  };
  useSoundStore.subscribe(applyVolume);

  const startAt = (seconds: number) => {
    const context = getAudioContext();
    if (!context || !engine.buffer) return;
    silence();
    if (!engine.gain || !engine.analyser) {
      engine.gain = context.createGain();
      engine.analyser = context.createAnalyser();
      engine.panner = context.createStereoPanner();
      engine.analyser.fftSize = 2048;
      // Avant le volume : couper le son ne fige pas la visualisation.
      engine.analyser.connect(engine.gain).connect(engine.panner).connect(context.destination);
    }
    applyVolume();
    const source = context.createBufferSource();
    source.buffer = engine.buffer;
    source.connect(engine.analyser);
    source.onended = () => {
      engine.source = null;
      engine.offset = 0;
      const { tracks, index, settings } = get();
      const isLast = !settings.isShuffled && index === tracks.length - 1;
      if (isLast && !settings.isRepeated) set({ status: 'stopped' });
      else get().step(1);
    };
    engine.offset = Math.min(Math.max(0, seconds), engine.buffer.duration);
    engine.startedAt = context.currentTime;
    engine.source = source;
    source.start(0, engine.offset);
    set({ status: 'playing' });
  };

  return {
    tracks: [],
    index: 0,
    status: 'stopped',
    settings: {
      volume: 0.8,
      isMuted: false,
      isShuffled: false,
      isRepeated: false,
      visualization: 0,
      showsPlaylist: true,
      showsMenuBar: false,
      ...(readStored(STORAGE_KEY) as Partial<PlayerSettings> | null),
    },
    setTracks: (tracks, index = 0) => {
      get().stop();
      set({ tracks, index });
    },
    addTracks: (tracks) => set({ tracks: [...get().tracks, ...tracks] }),
    removeTrack: (removed) => {
      const { tracks, index } = get();
      if (removed === index) get().stop();
      const remaining = tracks.filter((_, position) => position !== removed);
      set({ tracks: remaining, index: Math.max(0, Math.min(removed < index ? index - 1 : index, remaining.length - 1)) });
    },
    play: (index = get().index) => {
      const { status, tracks } = get();
      const context = getAudioContext();
      const track = tracks[index];
      if (!context || !track) return;
      if (status === 'paused' && index === get().index) {
        startAt(engine.offset);
        return;
      }
      get().stop();
      const request = engine.request;
      set({ index, status: 'loading' });
      loadTrack(context, track.path)
        .then((buffer) => {
          if (request !== engine.request) return;
          engine.buffer = buffer;
          set({
            tracks: get().tracks.map((entry) => (entry.path === track.path ? { ...entry, duration: buffer.duration } : entry)),
          });
          startAt(0);
        })
        .catch(() => {
          if (request === engine.request) set({ status: 'failed' });
        });
    },
    pause: () => {
      if (get().status !== 'playing') return;
      engine.offset = getPosition();
      silence();
      set({ status: 'paused' });
    },
    stop: () => {
      engine.request++;
      silence();
      engine.offset = 0;
      engine.buffer = null;
      set({ status: 'stopped' });
    },
    step: (offset) => {
      const { tracks, index, settings } = get();
      if (tracks.length === 0) return;
      // Comme sous XP, « Précédent » reprend d'abord le morceau depuis le début.
      if (offset === -1 && getPosition() > 3) {
        startAt(0);
        return;
      }
      if (settings.isShuffled && tracks.length > 1) {
        const others = tracks.map((_, position) => position).filter((position) => position !== index);
        get().play(others[Math.floor(Math.random() * others.length)]);
      } else {
        get().play((index + offset + tracks.length) % tracks.length);
      }
    },
    seek: (seconds) => {
      if (get().status === 'playing') startAt(seconds);
      else if (get().status === 'paused') engine.offset = seconds;
    },
    change: (changes) => {
      const settings = { ...get().settings, ...changes };
      set({ settings });
      writeStored(STORAGE_KEY, settings);
      applyVolume();
    },
  };
});
