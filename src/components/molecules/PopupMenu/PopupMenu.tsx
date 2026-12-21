import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MenuCloseContext } from './menuContext';
import { useMenuBehavior } from './useMenuBehavior';

/** Point ou rectangle (bouton) auquel le menu est accroché, en pixels d'écran. */
export interface MenuAnchor {
  left: number;
  top: number;
  bottom: number;
}

interface PopupMenuProps {
  anchor: MenuAnchor;
  onClose: () => void;
  onSideways?: (direction: 1 | -1) => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  /** Un `FloatingMenu`. */
  children: React.ReactNode;
}

/**
 * Menu ouvert, rendu au-dessus de tout le bureau et entier à l'écran : il
 * s'ouvre sous son point d'ancrage, ou au-dessus s'il n'y a pas la place.
 */
export const PopupMenu: React.FC<PopupMenuProps> = ({ anchor, onClose, onSideways, triggerRef, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: anchor.left, top: anchor.bottom });

  useMenuBehavior(ref, { close: onClose, onSideways, triggerRef });

  useLayoutEffect(() => {
    const menu = ref.current?.firstElementChild;
    if (!menu) return;
    const { width, height } = menu.getBoundingClientRect();
    const fitsBelow = anchor.bottom + height <= window.innerHeight;
    setPosition({
      left: Math.max(0, Math.min(anchor.left, window.innerWidth - width)),
      top: fitsBelow ? anchor.bottom : Math.max(0, Math.min(anchor.top, window.innerHeight) - height),
    });
  }, [anchor.left, anchor.top, anchor.bottom]);

  return createPortal(
    <MenuCloseContext.Provider value={onClose}>
      <div
        ref={ref}
        data-popup=""
        tabIndex={-1}
        style={{ position: 'fixed', ...position, zIndex: 20000, outline: 'none' }}
        // Le focus reste géré par le menu, jamais par le clic lui-même. Rien ne
        // remonte non plus à l'application (le portail est dans son arbre React).
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {children}
      </div>
    </MenuCloseContext.Provider>,
    document.getElementById('root') ?? document.body
  );
};
