import { createSettingsStore } from '@/common/stores/settingsStore';
import type { HighScore } from './rules';

export type Action = 'left' | 'right' | 'plunger' | 'nudgeLeft' | 'nudgeRight' | 'nudgeUp';
export const ACTIONS: Action[] = ['left', 'right', 'plunger', 'nudgeLeft', 'nudgeRight', 'nudgeUp'];

/** Touche désignée par sa place sur le clavier ; `label` est ce qui y est écrit. */
export interface KeyBinding {
  code: string;
  label: string;
}
export type KeyBindings = Record<Action, KeyBinding>;

export const DEFAULT_KEYS: KeyBindings = {
  left: { code: 'KeyS', label: 'S' },
  right: { code: 'KeyL', label: 'L' },
  plunger: { code: 'Space', label: '' },
  nudgeLeft: { code: 'KeyD', label: 'D' },
  nudgeRight: { code: 'KeyK', label: 'K' },
  nudgeUp: { code: 'KeyG', label: 'G' },
};

/** Les flèches doublent toujours les touches choisies, sauf si l'une d'elles a reçu un autre rôle. */
const ARROWS: Record<string, Action> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'plunger', ArrowUp: 'nudgeUp' };

export const actionFor = (keys: KeyBindings, code: string): Action | undefined => ACTIONS.find((action) => keys[action].code === code) ?? ARROWS[code];

/** Donne une touche à une action ; celle qui l'avait reçoit l'ancienne en échange. */
export const bindKey = (keys: KeyBindings, action: Action, binding: KeyBinding): KeyBindings => {
  const owner = ACTIONS.find((other) => other !== action && keys[other].code === binding.code);
  return { ...keys, ...(owner && { [owner]: keys[action] }), [action]: binding };
};

export interface HeavyWeatherSettings {
  players: number;
  hasSounds: boolean;
  hasMusic: boolean;
  keys: KeyBindings;
  highScores: HighScore[];
}

export const useHeavyWeatherSettings = createSettingsStore<HeavyWeatherSettings>('mid-2000-pc-heavy-weather-v1', {
  players: 1,
  hasSounds: true,
  hasMusic: true,
  keys: DEFAULT_KEYS,
  highScores: [],
});
