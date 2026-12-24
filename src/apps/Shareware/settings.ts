import type { Backdrop } from '@/common/stores/displayStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import type { PresetId } from './skins/rooms';

/** Ce que la boîte de la Démo laisse choisir. */
export interface DemoSetting {
  size: 'screen' | 'xga' | 'vga' | 'cga';
  isFull: boolean;
  hasMusic: boolean;
  loops: boolean;
}

/** Zicamp tel qu'on l'a laissé. */
export interface ZicampSetting {
  look: 'grey' | 'car' | 'tape' | 'minitel' | 'washer';
  /** Habillages déjà portés. */
  worn: ZicampSetting['look'][];
  /** De 0 à 1. */
  volume: number;
  /** En décibels. */
  preamp: number;
  bands: number[];
  /** `null` : réglé à la main. */
  preset: PresetId | null;
  isShuffled: boolean;
  isRepeated: boolean;
  showsList: boolean;
  showsEqualizer: boolean;
}

/** Réglages des programmes d'Essayez-Moi, gardés d'une fois sur l'autre. */
interface SharewareSettings {
  isPixelMute: boolean;
  /** Kévin a déjà demandé où était sa chatte. */
  isPixelMissed: boolean;
  isTankMute: boolean;
  /** Papiers peints des bureaux 2, 3 et 4 du Cube ; vide tant qu'on n'en a pas changé. */
  cubeWalls: Backdrop[];
  demo: DemoSetting;
  zicamp: ZicampSetting;
}

export const useSharewareStore = createSettingsStore<SharewareSettings>('mid-2000-pc-shareware-v1', {
  isPixelMute: false,
  isPixelMissed: false,
  isTankMute: false,
  cubeWalls: [],
  demo: { size: 'screen', isFull: true, hasMusic: true, loops: false },
  zicamp: { look: 'grey', worn: [], volume: 0.75, preamp: 0, bands: Array<number>(10).fill(0), preset: 'flat', isShuffled: false, isRepeated: false, showsList: true, showsEqualizer: true },
});
