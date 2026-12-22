import { createSettingsStore } from './settingsStore';

/** Effets de « Options de performances ». */
export const VISUAL_EFFECTS = ['animations', 'menuShadows', 'dragContents', 'labelShadows', 'smoothFonts'] as const;
export type VisualEffect = (typeof VISUAL_EFFECTS)[number];

export interface EffectsSettings {
  /** Effets retirés ; tous sont actifs au départ. */
  off: VisualEffect[];
  /** Lettres adoucies à toutes les tailles, au lieu du dessin au point près de Windows XP. */
  clearType: boolean;
}

export const useEffectsStore = createSettingsStore<EffectsSettings>('mid-2000-pc-effects-v1', { off: [], clearType: false });

/** Traduit les réglages en attributs `data-no-...` de la page (voir `styles/effects.css`). */
export const applyEffects = ({ off, clearType }: EffectsSettings): void => {
  document.documentElement.toggleAttribute('data-clear-type', clearType);
  for (const effect of VISUAL_EFFECTS) {
    document.documentElement.toggleAttribute(`data-no-${effect.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, off.includes(effect));
  }
};
