import { TASKBAR_HEIGHT } from '../constants/layout';
import { useTaskbarSettingsStore } from '../stores/taskbarSettingsStore';
import type { WindowInfo } from '../types/window';
import type { WindowGeometry } from './windowGeometry';

export interface WorkArea {
  width: number;
  height: number;
}

/** Liseré qui reste d'une barre des tâches masquée. */
const HIDDEN_TASKBAR_HEIGHT = 3;

const taskbarHeight = (): number =>
  useTaskbarSettingsStore.getState().settings.autoHide ? HIDDEN_TASKBAR_HEIGHT : TASKBAR_HEIGHT;

/**
 * Zone de travail du bureau : l'écran moins la barre des tâches. Sans DOM
 * (tests en environnement `node`), elle est infinie : rien n'est borné.
 */
export const getWorkArea = (): WorkArea =>
  typeof window === 'undefined'
    ? { width: Infinity, height: Infinity }
    : { width: window.innerWidth, height: Math.max(0, window.innerHeight - taskbarHeight()) };

/** Rectangle réellement occupé à l'écran : une fenêtre agrandie remplit la zone de travail. */
export const getWindowRect = (
  target: Pick<WindowInfo, 'isMaximized' | 'isFullScreen' | 'position' | 'size'>
): WindowGeometry => {
  if (target.isFullScreen) return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
  return target.isMaximized ? { x: 0, y: 0, ...getWorkArea() } : { ...target.position, ...target.size };
};

/** Écart entre deux rangs de fenêtres : laisse la place à une boîte de dialogue. */
const Z_INDEX_STEP = 10;
/** Le plein écran couvre la barre des tâches et ses bulles, sous l'écran de veille. */
const FULL_SCREEN_Z_INDEX = 13000;
/** Rang de base des fenêtres « Toujours visible », sous la barre des tâches (10000). */
const ALWAYS_ON_TOP_Z_INDEX = 5000;

/**
 * `z-index` CSS d'une fenêtre d'après son rang dans l'empilement. Les rangs
 * sont espacés pour que la boîte de dialogue d'une fenêtre (`layer` 1) passe
 * au-dessus d'elle sans recouvrir la fenêtre suivante.
 */
export const getWindowZIndex = (
  target: Pick<WindowInfo, 'zIndex' | 'alwaysOnTop' | 'isFullScreen'>,
  layer = 0
): number => (target.isFullScreen ? FULL_SCREEN_Z_INDEX : target.zIndex * Z_INDEX_STEP) + (target.alwaysOnTop ? ALWAYS_ON_TOP_Z_INDEX : 0) + layer;
