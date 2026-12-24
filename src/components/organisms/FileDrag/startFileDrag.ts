import { FileTarget, findDropTarget, useFileDragStore } from '@/common/stores/fileDragStore';
import { dropOperation, TransferOp, useFileJobsStore } from '@/common/stores/fileJobsStore';
import { tried } from '@/common/tips/triedStore';

const DRAG_THRESHOLD = 4;

interface FileDragOptions {
  /** L'appui qui commence le geste. */
  event: React.PointerEvent;
  icon: string;
  paths: string[];
  /** Relâché au-dessus d'une cible. */
  onDrop: (target: FileTarget, op: TransferOp) => void;
  /** Fin de l'opération choisie dans le menu du bouton droit. */
  onDone: (error: string | null) => void;
  /** Relâché sans avoir bougé : c'était un simple clic. */
  onClick?: () => void;
}

/** Le relâchement du bouton droit ouvrirait aussi le menu contextuel ordinaire. */
export const skipNextContextMenu = (): void => {
  const skip = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener('contextmenu', skip, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('contextmenu', skip, true), 200);
};

/**
 * Suit le pointeur jusqu'au relâchement et montre les fichiers glissés sous
 * lui (`FileDragLayer`). Au bouton droit, un menu demande quoi en faire. Échap
 * abandonne le glissement.
 */
export const startFileDrag = ({ event, icon, paths, onDrop, onDone, onClick }: FileDragOptions): void => {
  const { setDrag } = useFileDragStore.getState();
  const start = { x: event.clientX, y: event.clientY };
  const isRightButton = event.button === 2;
  let isDragging = false;

  const handleMove = (move: PointerEvent) => {
    isDragging ||= Math.hypot(move.clientX - start.x, move.clientY - start.y) >= DRAG_THRESHOLD;
    if (!isDragging) return;
    const target = findDropTarget(move.clientX, move.clientY);
    const isCopy = target?.kind === 'folder' ? dropOperation(paths, target.path, move) === 'copy' : target?.kind === 'program' || move.ctrlKey;
    setDrag({ icon, count: paths.length, x: move.clientX, y: move.clientY, isCopy: isCopy && !isRightButton });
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
    if (isRightButton) skipNextContextMenu();
    const target = findDropTarget(up.clientX, up.clientY);
    if (!target) return;
    if (target.kind === 'program') {
      target.accept(paths);
      return;
    }
    if (isRightButton && target.kind === 'folder') {
      useFileJobsStore.getState().setDropMenu({ x: up.clientX, y: up.clientY, paths, dir: target.path, onDone });
      tried('glisser-bouton-droit');
      return;
    }
    onDrop(target, target.kind === 'folder' ? dropOperation(paths, target.path, up) : 'move');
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
