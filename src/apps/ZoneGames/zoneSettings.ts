import { createSettingsStore } from '@/common/stores/settingsStore';

/** Débutant, intermédiaire, expert. */
export type Level = 0 | 1 | 2;
export const LEVELS: Level[] = [0, 1, 2];

export type ZoneGame = 'spades' | 'backgammon';

interface ZoneSettings {
  level: Level;
  chatsAtStart: boolean;
  hasSound: boolean;
  /** « Afficher à chaque fois » de la présentation. */
  showsIntro: boolean;
}

const DEFAULTS: ZoneSettings = { level: 0, chatsAtStart: true, hasSound: true, showsIntro: true };

/** Chaque jeu garde ses propres réglages, comme dans le Registre. */
export const useZoneSettings = {
  spades: createSettingsStore('mid-2000-pc-zone-spades-v1', DEFAULTS),
  backgammon: createSettingsStore('mid-2000-pc-zone-backgammon-v1', DEFAULTS),
} as const;
