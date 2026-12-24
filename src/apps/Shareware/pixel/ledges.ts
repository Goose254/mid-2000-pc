/** Ce sur quoi une chatte peut marcher : le haut des fenêtres et la barre des tâches. */
import type { WindowInfo } from '@/common/types/window';
import { getWindowZIndex, WorkArea } from '@/common/utils/workArea';

export interface Ledge {
  /** Identifiant de la fenêtre, ou `TASKBAR`. */
  id: string;
  x: number;
  y: number;
  width: number;
  /** `z-index` de qui s'y tient. */
  z: number;
}

export const TASKBAR = 'taskbar';
/** Devant la barre des tâches ; derrière elle quand le menu Démarrer est ouvert. */
const TASKBAR_Z = 10001;
const BEHIND_TASKBAR_Z = 9985;
/** Au-dessus d'une fenêtre plus haute, elle sortirait de l'écran. */
const HEADROOM = 48;
/** En deçà, il n'y a pas la place de se retourner. */
const NARROWEST = 70;

const taskbarOf = ({ width, height }: WorkArea, isMenuOpen: boolean): Ledge => ({ id: TASKBAR, x: 0, y: height, width, z: isMenuOpen ? BEHIND_TASKBAR_Z : TASKBAR_Z });

const isStanding = ({ isMinimized, isMaximized, isFullScreen, animationState, position }: WindowInfo): boolean =>
  !isMinimized && !isMaximized && !isFullScreen && animationState !== 'minimizing' && position.y >= HEADROOM;

const topOf = (window: WindowInfo): Ledge => ({ id: window.id, x: window.position.x, y: window.position.y, width: window.size.width, z: getWindowZIndex(window, 1) });

/** Le haut de chaque fenêtre, même caché : qui s'y trouve y reste. */
export const groundsOf = (windows: WindowInfo[], area: WorkArea, isMenuOpen = false): Ledge[] => [...windows.filter(isStanding).map(topOf), taskbarOf(area, isMenuOpen)];

/** Les parties qu'aucune autre fenêtre ne recouvre, où l'on peut sauter. */
export const ledgesOf = (windows: WindowInfo[], area: WorkArea, isMenuOpen = false): Ledge[] => {
  const shown = windows.filter(({ isMinimized, animationState }) => !isMinimized && animationState !== 'minimizing');
  const ledges = shown.filter(isStanding).flatMap((window) => {
    const top = topOf(window);
    const rank = getWindowZIndex(window);
    let parts = [[Math.max(0, top.x), Math.min(area.width, top.x + top.width)]];
    for (const other of shown) {
      if (getWindowZIndex(other) <= rank) continue;
      const isFull = other.isMaximized || other.isFullScreen;
      const [left, right] = isFull ? [0, area.width] : [other.position.x, other.position.x + other.size.width];
      const [above, below] = isFull ? [0, area.height] : [other.position.y, other.position.y + other.size.height];
      if (above > top.y + 4 || below < top.y - 30) continue;
      parts = parts.flatMap(([from, to]) => [[from, Math.min(to, left)], [Math.max(from, right), to]].filter(([start, end]) => end > start));
    }
    return parts.filter(([from, to]) => to - from >= NARROWEST).map(([from, to]) => ({ ...top, x: from, width: to - from }));
  });
  return [...ledges, taskbarOf(area, isMenuOpen)];
};
