import React, { useContext, useId, useRef } from 'react';
import { MenuBarContext } from './menuBarContext';
import { PopupMenu } from './PopupMenu';

interface MenuButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Contenu du bouton. */
  face: React.ReactNode;
  openClassName: string;
  /** Un `FloatingMenu`. */
  menu: React.ReactNode;
}

/**
 * Bouton d'une barre qui ouvre un menu dès qu'on l'enfonce. Quand un menu de la
 * barre est ouvert, survoler un autre bouton (ou ← →) passe au sien.
 */
export const MenuButton: React.FC<MenuButtonProps> = ({ face, openClassName, menu, className, ...props }) => {
  const id = useId();
  const { openMenuId, setOpenMenuId } = useContext(MenuBarContext);
  const ref = useRef<HTMLButtonElement>(null);
  const isOpen = openMenuId === id;

  const toggle = () => setOpenMenuId(isOpen ? null : id);

  const goSideways = (direction: 1 | -1) => {
    const buttons = [...(ref.current?.parentElement?.querySelectorAll<HTMLElement>('[data-menu-button]') ?? [])];
    const next = buttons[(buttons.indexOf(ref.current!) + direction + buttons.length) % buttons.length];
    if (next) setOpenMenuId(next.dataset.menuButton ?? null);
  };

  return (
    <>
      <button
        ref={ref}
        type="button"
        data-menu-button={id}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={[className, isOpen ? openClassName : ''].filter(Boolean).join(' ')}
        onMouseDown={(event) => {
          // La zone de texte garde le focus et sa sélection.
          event.preventDefault();
          if (event.button === 0) toggle();
        }}
        onMouseEnter={() => {
          if (openMenuId !== null) setOpenMenuId(id);
        }}
        onClick={(event) => {
          // `detail` nul : bouton activé au clavier.
          if (event.detail === 0) toggle();
        }}
        {...props}
      >
        {face}
      </button>
      {isOpen && ref.current && (
        <PopupMenu
          anchor={ref.current.getBoundingClientRect()}
          onClose={() => setOpenMenuId(null)}
          onSideways={goSideways}
          triggerRef={ref}
        >
          {menu}
        </PopupMenu>
      )}
    </>
  );
};
