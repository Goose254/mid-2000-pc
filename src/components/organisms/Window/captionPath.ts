import { useShellStore } from '@/common/stores/shellStore';
import type { WindowAnimationState } from '@/common/types/window';
import type { WindowGeometry } from '@/common/utils/windowGeometry';
import { minimizedPlace } from './minimized';

/** Durée du trajet, la même pour réduire, agrandir et restaurer. */
export const CAPTION_FLIGHT_MS = 250;

export interface CaptionPath {
  from: WindowGeometry;
  to: WindowGeometry;
}

/** Départ et arrivée de la barre de titre ; aucun trajet pour une fenêtre sans bouton dans la barre des tâches. */
export const flightOf = (
  id: string,
  state: WindowAnimationState | undefined,
  current: WindowGeometry,
  other: WindowGeometry
): CaptionPath | null => {
  if (state === 'maximizing' || state === 'unmaximizing') return { from: current, to: other };
  if (state !== 'minimizing' && state !== 'restoring') return null;

  const name = CSS.escape(id);
  const button = useShellStore.getState().isRunning
    ? document.querySelector(`[data-taskbar-button][data-window-id="${name}"], [data-window-group~="${name}"]`)?.getBoundingClientRect()
    : minimizedPlace(id);
  if (!button) return null;
  const { x, y, width, height } = button;
  return state === 'minimizing' ? { from: current, to: { x, y, width, height } } : { from: { x, y, width, height }, to: current };
};
