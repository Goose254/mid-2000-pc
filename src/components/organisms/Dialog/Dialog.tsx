import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './Dialog.module.scss';

import { TitleBar } from '@/components/molecules/TitleBar/TitleBar';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowRect, getWindowZIndex, getWorkArea } from '@/common/utils/workArea';
import { TITLE_BAR_HEIGHT } from '@/common/utils/windowGeometry';
import { useDialogStack } from './useDialogStack';

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

interface DialogProps {
  /** Fenêtre parente, bloquée tant que la boîte est ouverte. */
  windowId: string;
  title: string;
  onClose: () => void;
  /** Action de la touche Entrée (validation). */
  onEnter?: () => void;
  children: React.ReactNode;
}

/**
 * Boîte de dialogue modale, commune à toutes les applications.
 *
 * Rendue via un portail au-dessus de sa fenêtre parente, centrée sur elle et
 * entière à l'écran. Un voile transparent couvre la fenêtre parente : cliquer
 * dessus fait clignoter la boîte, comme sous XP. Le clavier (Entrée, Échap,
 * Tab) ne l'atteint que si sa fenêtre est active et qu'aucune autre boîte
 * n'est ouverte par-dessus.
 */
export const Dialog: React.FC<DialogProps> = ({ windowId, title, onClose, onEnter, children }) => {
  const parentWindow = useWindowsStore((state) => state.windows.find((window) => window.id === windowId));
  const [flashesLeft, setFlashesLeft] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const isTopDialog = useDialogStack();

  const isParentActive = parentWindow?.isActive ?? false;

  useEffect(() => {
    if (flashesLeft === 0) return;
    const flashTimeout = setTimeout(() => setFlashesLeft(flashesLeft - 1), 60);
    return () => clearTimeout(flashTimeout);
  }, [flashesLeft]);

  // À l'ouverture : centrée sur le parent mais jamais hors de l'écran (parent
  // plus petit que la boîte, ou près d'un bord), et le focus sur son premier
  // champ, à défaut son premier bouton.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const rect = dialog.getBoundingClientRect();
    const area = getWorkArea();
    const inside = (start: number, length: number, limit: number) =>
      Math.max(0, Math.min(start, limit - length)) - start;
    setDragOffset({ x: inside(rect.left, rect.width, area.width), y: inside(rect.top, rect.height, area.height) });

    const body = dialog.querySelector(`.${styles.dialogBody}`);
    const target =
      body?.querySelector<HTMLElement>('[autofocus], [data-autofocus]') ??
      body?.querySelector<HTMLElement>('input[type="text"], input[type="number"], input:not([type]), textarea') ??
      body?.querySelector<HTMLElement>('button:not(:disabled)');
    // Le contenu a pu prendre le focus lui-même (`autoFocus`).
    if (!dialog.contains(document.activeElement)) (target ?? dialog).focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isParentActive || !isTopDialog() || event.defaultPrevented) return;
      const focused = document.activeElement as HTMLElement | null;

      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'Enter' && onEnter) {
        // Entrée active le bouton qui a le focus (« Non », « Annuler »...) ;
        // ailleurs dans la boîte, elle vaut pour le bouton par défaut.
        if (dialogRef.current?.contains(focused) && focused?.matches('button, textarea')) return;
        event.preventDefault();
        onEnter();
      } else if (event.key === 'Tab') {
        // Boîte modale : Tab tourne dans la boîte.
        const items = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
        if (items.length === 0) return;
        const edge = event.shiftKey ? items[0] : items[items.length - 1];
        if (focused === edge || !dialogRef.current?.contains(focused)) {
          event.preventDefault();
          (event.shiftKey ? items[items.length - 1] : items[0]).focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onEnter, isParentActive, isTopDialog]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (!dragStart.current) return;
      setDragOffset({
        x: event.clientX - dragStart.current.x,
        y: event.clientY - dragStart.current.y,
      });
    };
    const handlePointerUp = () => {
      if (!dragStart.current) return;
      dragStart.current = null;

      // Relâchée hors de portée, la barre de titre est ramenée dans l'écran.
      const rect = dialogRef.current?.getBoundingClientRect();
      if (!rect) return;
      const limit = getWorkArea().height - TITLE_BAR_HEIGHT;
      const correction = Math.max(0, Math.min(rect.top, limit)) - rect.top;
      if (correction !== 0) setDragOffset((offset) => ({ ...offset, y: offset.y + correction }));
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  if (!parentWindow) return null;

  const isDialogActive = isParentActive && flashesLeft % 2 === 0;
  const parentRect = getWindowRect(parentWindow);

  const handleDragStart = (event: React.PointerEvent) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
    dragStart.current = { x: event.clientX - dragOffset.x, y: event.clientY - dragOffset.y };
  };

  // Les évènements React traversent le portail vers la fenêtre parente ; un
  // clic dans la boîte ne doit pas y déclencher sélection ou menu contextuel.
  const stop = (event: React.SyntheticEvent) => event.stopPropagation();

  return createPortal(
    <div
      data-popup=""
      className={styles.backdrop}
      style={{
        left: parentRect.x,
        top: parentRect.y,
        width: parentRect.width,
        height: parentRect.height,
        zIndex: getWindowZIndex(parentWindow, 1),
        // Masquée avec sa fenêtre, mais toujours montée : la saisie est gardée.
        display: parentWindow.isMinimized || parentWindow.animationState === 'minimizing' ? 'none' : undefined,
      }}
      onMouseDown={(event) => {
        event.stopPropagation();
        useWindowsStore.getState().bringToFront(windowId);
        if (event.target === event.currentTarget) setFlashesLeft(5);
      }}
      onPointerDown={stop}
      onClick={stop}
      onDoubleClick={stop}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyDown={stop}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`${styles.dialog} ${isDialogActive ? '' : styles.inactive}`}
        style={{ transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)` }}
      >
        <div className={styles.dialogTitleBar} onPointerDown={handleDragStart}>
          <TitleBar
            options={{
              title,
              isActive: isDialogActive,
              buttons: { close: { visible: true, enabled: true, action: onClose } },
            }}
          />
        </div>
        <div className={styles.dialogContentRow}>
          <div className={styles.dialogLeftBorder}></div>
          <div className={styles.dialogBody}>{children}</div>
          <div className={styles.dialogRightBorder}></div>
        </div>
        <div className={styles.dialogBottomBorder}></div>
      </div>
    </div>,
    document.getElementById('root') ?? document.body
  );
};
