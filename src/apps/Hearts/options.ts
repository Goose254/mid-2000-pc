import { createSettingsStore } from '@/common/stores/settingsStore';

export const SPEEDS = ['slow', 'normal', 'fast'] as const;

export interface HeartsOptions {
  speed: (typeof SPEEDS)[number];
  hasSound: boolean;
  /** Noms donnés aux adversaires ; vide : ceux de Windows. */
  names: string[];
}

export const useHeartsOptions = createSettingsStore<HeartsOptions>('mid-2000-pc-hearts-v1', { speed: 'normal', hasSound: false, names: ['', '', ''] });

/** Attente avant qu'un adversaire joue, et temps laissé pour regarder le pli. */
export const DELAYS: Record<HeartsOptions['speed'], [play: number, trick: number]> = { slow: [800, 1800], normal: [420, 1000], fast: [120, 500] };
