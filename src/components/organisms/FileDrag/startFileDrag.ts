import { DropTarget, findDropTarget, useFileDragStore } from '@/common/stores/fileDragStore';

const DRAG_THRESHOLD = 4;

interface FileDragOptions {
  /** L'appui qui commence le geste. */
  event: React.PointerEvent;
  icon: string;
  count: number;
  /** Relâché au-dessus d'une cible ; `isCopy` si Ctrl est enfoncé. */
  onDrop: (target: DropTarget, isCopy: boolean) => void;
  /** Relâché sans avoir bougé : c'était un simple clic. */
  onClick?: () => void;
}

/**
 * Suit le pointeur jusqu'au relâchement et montre les fichiers glissés sous
 * lui (`FileDragLayer`). Échap abandonne le glissement.
 */
export const startFileDrag = ({ event, icon, count, onDrop, onClick }: FileDragOptions): void => {
  const { setDrag } = useFileDragStore.getState();
  const start = { x: event.clientX, y: event.clientY };
  let isDragging = false;

  const handleMove = (move: PointerEvent) => {
    isDragging ||= Math.hypot(move.clientX - start.x, move.clientY - start.y) >= DRAG_THRESHOLD;
    if (isDragging) setDrag({ icon, count, x: move.clientX, y: move.clientY, isCopy: move.ctrlKey });
  };
  const stop = () => {
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', handleUp);
    window.removeEventListener('pointercancel', stop);
    window.removeEventListener('keydown', handleKeyDown, true);
    setDrag(null);
  };
  const handleUp = (up: PointerEvent) => {
    stop();
    if (!isDragging) {
      onClick?.();
      return;
    }
    const target = findDropTarget(up.clientX, up.clientY);
    if (target) onDrop(target, up.ctrlKey);
  };
  const handleKeyDown = (key: KeyboardEvent) => {
    if (key.key !== 'Escape' || !isDragging) return;
    key.stopPropagation();
    stop();
  };

  window.addEventListener('pointermove', handleMove);
  window.addEventListener('pointerup', handleUp);
  window.addEventListener('pointercancel', stop);
  window.addEventListener('keydown', handleKeyDown, true);
};
