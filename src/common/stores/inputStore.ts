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
  /** « Verrouillage du clic » : un bouton tenu assez longtemps reste enfoncé. */
  clickLock: boolean;
  clickLockMs: number;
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
  /** Maj de droite tenue huit secondes propose les touches filtres. */
  filterKeysShortcut: boolean;
  /** « Touches bascules » : un bip pour Verr. maj, Verr. num et Arrêt défil. */
  toggleKeys: boolean;
  /** Verr. num tenue cinq secondes propose les touches bascules. */
  toggleKeysShortcut: boolean;
  /** « Sentinelle sonore » : l'écran clignote quand Windows émet un son. */
  soundSentry: boolean;
  highContrast: boolean;
  /** Minutes d'inactivité qui arrêtent les options d'accessibilité ; 0 : jamais. */
  resetMinutes: number;
  /** Un raccourci demande avant d'activer une option. */
  warnsOnShortcut: boolean;
  /** Un son quand un raccourci change une option. */
  soundsOnShortcut: boolean;
}

export const DEFAULT_INPUT: InputSettings = {
  doubleClickMs: 500,
  pointerScheme: 'windows',
  pointerTrails: 0,
  hideWhileTyping: false,
  showLocation: false,
  clickLock: false,
  clickLockMs: 1200,
  wheelLines: 3,
  repeatDelay: 250,
  repeatInterval: 33,
  caretBlinkMs: null,
  stickyKeys: false,
  stickyKeysShortcut: true,
  filterKeys: false,
  filterKeysShortcut: true,
  toggleKeys: false,
  toggleKeysShortcut: true,
  soundSentry: false,
  highContrast: false,
  resetMinutes: 0,
  warnsOnShortcut: true,
  soundsOnShortcut: true,
};

export const useInputStore = createSettingsStore('mid-2000-pc-input-v1', DEFAULT_INPUT);
