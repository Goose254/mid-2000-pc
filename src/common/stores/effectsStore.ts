import { createSettingsStore } from './settingsStore';

/** Effets de « Options de performances ». */
export const VISUAL_EFFECTS = ['animations', 'menuShadows', 'labelShadows', 'smoothFonts'] as const;
export type VisualEffect = (typeof VISUAL_EFFECTS)[number];

/** Effets retirés ; tous sont actifs au départ. */
export const useEffectsStore = createSettingsStore<{ off: VisualEffect[] }>('mid-2000-pc-effects-v1', { off: [] });

/** Traduit les réglages en attributs `data-no-...` de la page (voir `styles/effects.css`). */
export const applyEffects = (off: VisualEffect[]): void => {
  for (const effect of VISUAL_EFFECTS) {
    document.documentElement.toggleAttribute(`data-no-${effect.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, off.includes(effect));
  }
};
