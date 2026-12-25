import type { WindowInfo } from '@/common/types/window';
import type { WindowGeometry } from '@/common/utils/windowGeometry';
import { getWorkArea } from '@/common/utils/workArea';

/** Taille d'une fenêtre réduite sous Windows XP. */
const MINIMIZED_WIDTH = 160;
const MINIMIZED_HEIGHT = 30;

/** Rang de chaque fenêtre réduite : les autres ne bougent pas quand l'une s'en va. */
const ranks = new Map<string, number>();

/** Sans barre des tâches, elles se rangent en bas à gauche, puis vers la droite, puis au-dessus. */
export const placeAt = (rank: number): WindowGeometry => {
  const { width, height } = getWorkArea();
  const perRow = Math.max(1, Math.floor(width / MINIMIZED_WIDTH));
  return {
    x: (rank % perRow) * MINIMIZED_WIDTH,
    y: height - (Math.floor(rank / perRow) + 1) * MINIMIZED_HEIGHT,
    width: MINIMIZED_WIDTH,
    height: MINIMIZED_HEIGHT,
  };
};

/** Place d'une fenêtre réduite, ou qui va l'être : la première qui est libre. */
export const minimizedPlace = (id: string): WindowGeometry => {
  let rank = ranks.get(id) ?? 0;
  if (!ranks.has(id)) {
    const taken = new Set(ranks.values());
    while (taken.has(rank)) rank += 1;
    ranks.set(id, rank);
  }
  return placeAt(rank);
};

/** Fenêtres réduites ; celles qui ne le sont plus rendent leur place. */
export const minimizedWindows = (windows: WindowInfo[]): WindowInfo[] => {
  const staying = windows.filter(({ isMinimized, isElsewhere, animationState }) => !isElsewhere && (isMinimized || animationState === 'minimizing'));
  for (const id of [...ranks.keys()]) if (!staying.some((window) => window.id === id)) ranks.delete(id);
  return staying.filter(({ isMinimized }) => isMinimized);
};
