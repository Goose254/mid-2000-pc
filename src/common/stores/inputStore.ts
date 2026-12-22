import type { PointerScheme } from '@/styles/cursors';
import { createSettingsStore } from './settingsStore';

/** Souris, clavier et accessibilité. */
export interface InputSettings {
  /** Délai maximal entre les deux clics d'un double-clic (ms). */
  doubleClickMs: number;
  pointerScheme: PointerScheme;
  /** Images laissées derrière le pointeur ; 0 pour aucune. */
  pointerTrails: number;
  hideWhileTyping: boolean;
  /** Cercles autour du pointeur quand on appuie sur Ctrl. */
  showLocation: boolean;
  /** Lignes défilées à chaque cran de la roulette. */
  wheelLines: number;
  /** Délai avant répétition et intervalle entre deux répétitions (ms). */
  repeatDelay: number;
  repeatInterval: number;
  /** Période de clignotement du curseur (ms) ; 0 : il ne clignote pas, `null` : celle du navigateur. */
  caretBlinkMs: number | null;
  stickyKeys: boolean;
  /** Cinq appuis sur Maj proposent les touches rémanentes. */
  stickyKeysShortcut: boolean;
  /** « Touches filtres » : une touche maintenue ne se répète pas. */
  filterKeys: boolean;
  /** « Touches bascules » : un bip pour Verr. maj, Verr. num et Arrêt défil. */
  toggleKeys: boolean;
  /** « Sentinelle sonore » : l'écran clignote quand Windows émet un son. */
  soundSentry: boolean;
  highContrast: boolean;
}

export const DEFAULT_INPUT: InputSettings = {
  doubleClickMs: 500,
  pointerScheme: 'windows',
  pointerTrails: 0,
  hideWhileTyping: false,
  showLocation: false,
  wheelLines: 3,
  repeatDelay: 250,
  repeatInterval: 33,
  caretBlinkMs: null,
  stickyKeys: false,
  stickyKeysShortcut: true,
  filterKeys: false,
  toggleKeys: false,
  soundSentry: false,
  highContrast: false,
};

export const useInputStore = createSettingsStore('mid-2000-pc-input-v1', DEFAULT_INPUT);
