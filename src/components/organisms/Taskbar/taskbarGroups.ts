import type { WindowInfo } from '@/common/types/window';

/** Largeur sous laquelle un bouton de fenêtre n'est plus lisible, en pixels. */
const MIN_BUTTON_WIDTH = 90;

export interface TaskbarWindowGroup {
  appId: string;
  windows: WindowInfo[];
}

/**
 * Boutons de la barre des tâches. Tant qu'ils tiennent dans `width`, chaque
 * fenêtre a le sien ; ensuite les applications qui ont le plus de fenêtres
 * n'en gardent qu'un, à la place de leur première fenêtre.
 */
export const groupTaskbarWindows = (
  windows: WindowInfo[],
  appIdOf: (window: WindowInfo) => string,
  width: number
): TaskbarWindowGroup[] => {
  const byApp = new Map<string, WindowInfo[]>();
  for (const window of windows) {
    const appId = appIdOf(window);
    byApp.set(appId, [...(byApp.get(appId) ?? []), window]);
  }

  const capacity = Math.max(1, Math.floor(width / MIN_BUTTON_WIDTH));
  const grouped = new Set<string>();
  let count = windows.length;
  for (const [appId, own] of [...byApp].sort(([, a], [, b]) => b.length - a.length)) {
    if (count <= capacity || own.length < 2) break;
    grouped.add(appId);
    count -= own.length - 1;
  }

  return windows.flatMap((window) => {
    const appId = appIdOf(window);
    if (!grouped.has(appId)) return [{ appId, windows: [window] }];
    const own = byApp.get(appId)!;
    return own[0] === window ? [{ appId, windows: own }] : [];
  });
};
