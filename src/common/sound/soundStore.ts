import { create } from 'zustand';
import { isRemoteSession, readRemote } from '../network/link';
import { isDeviceWorking } from '../stores/devicesStore';
import { serviceState } from '../stores/servicesStore';
import { useSystemStore } from '../stores/systemStore';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-sound-v1';

/** Entrées du Contrôle du volume. Tous les sons de la simulation passent par `wave`. */
export type SoundChannel = 'wave' | 'synth' | 'cd' | 'line';

interface ChannelSettings {
  volume: number;
  /** De -1 (gauche) à 1 (droite). */
  balance: number;
  isMuted: boolean;
}

const CHANNEL: ChannelSettings = { volume: 1, balance: 0, isMuted: false };

export interface SoundSettings {
  /** Volume principal, de 0 à 1. */
  volume: number;
  balance: number;
  isMuted: boolean;
  /** Grave et aigu, de -1 à 1. */
  tone: { bass: number; treble: number };
  channels: Record<SoundChannel, ChannelSettings>;
  /** Icône de volume dans la zone de notification. */
  showTrayIcon: boolean;
  /** Modèle de sons : ceux de Windows, ou aucun. */
  scheme: 'windows' | 'none';
}

const DEFAULTS: SoundSettings = {
  volume: 0.7,
  balance: 0,
  isMuted: false,
  tone: { bass: 0, treble: 0 },
  channels: { wave: CHANNEL, synth: CHANNEL, cd: CHANNEL, line: { ...CHANNEL, isMuted: true } },
  showTrayIcon: true,
  scheme: 'windows',
};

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

/** Volume réel : nul quand le son est coupé, sa carte désactivée ou son service arrêté. */
export const masterVolume = (): number => {
  const { volume, isMuted, channels } = useSoundStore.getState().settings;
  const hasDevice = serviceState('AudioSrv').isRunning && !useSystemStore.getState().isSafeMode && isDeviceWorking('sound-card');
  // À distance, le client a pu choisir de ne pas faire venir le son.
  if (isRemoteSession() && !readRemote()?.hasSound) return 0;
  return isMuted || channels.wave.isMuted || !hasDevice ? 0 : volume * channels.wave.volume;
};

/** Balance réelle, de -1 à 1. */
export const masterBalance = (): number => {
  const { balance, channels } = useSoundStore.getState().settings;
  return Math.max(-1, Math.min(1, balance + channels.wave.balance));
};
