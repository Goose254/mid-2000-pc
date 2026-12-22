import { createSettingsStore } from '@/common/stores/settingsStore';
import type { Placement } from './geometry';

export interface MagnifierSettings extends Placement {
  level: number;
  followsMouse: boolean;
  followsKeyboard: boolean;
  followsText: boolean;
  isInverted: boolean;
  startsMinimized: boolean;
  isShown: boolean;
  /** « Ne plus afficher ce message ». */
  isWelcomeOff: boolean;
}

export const useMagnifierSettings = createSettingsStore<MagnifierSettings>('mid-2000-pc-magnifier-v1', {
  level: 2,
  followsMouse: true,
  followsKeyboard: true,
  followsText: true,
  isInverted: false,
  startsMinimized: false,
  isShown: true,
  isWelcomeOff: false,
  dock: 'top',
  thickness: 110,
  floating: { x: 200, y: 160, width: 320, height: 160 },
});
