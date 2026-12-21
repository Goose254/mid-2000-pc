import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-sound-v1';

export interface SoundSettings {
  /** Volume principal, de 0 à 1. */
  volume: number;
  isMuted: boolean;
  /** Icône de volume dans la zone de notification. */
  showTrayIcon: boolean;
  /** Modèle de sons : ceux de Windows, ou aucun. */
  scheme: 'windows' | 'none';
}

const DEFAULTS: SoundSettings = { volume: 0.7, isMuted: false, showTrayIcon: true, scheme: 'windows' };

interface SoundState {
  settings: SoundSettings;
  change: (changes: Partial<SoundSettings>) => void;
}

/** Réglages du son, conservés d'une visite à l'autre. */
export const useSoundStore = create<SoundState>((set, get) => ({
  settings: { ...DEFAULTS, ...(readStored(STORAGE_KEY) as Partial<SoundSettings> | null) },
  change: (changes) => {
    const settings = { ...get().settings, ...changes };
    writeStored(STORAGE_KEY, settings);
    set({ settings });
  },
}));

/** Volume réel : nul quand le son est coupé. */
export const masterVolume = (): number => {
  const { volume, isMuted } = useSoundStore.getState().settings;
  return isMuted ? 0 : volume;
};
