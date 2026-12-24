import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { handleMenuKey, MenuKeyboardOptions } from './menuNavigation';

interface MenuBehaviorOptions extends MenuKeyboardOptions {
  /** Bouton qui ouvre le menu : il le referme lui-même, on ignore ses clics. */
  triggerRef?: RefObject<HTMLElement | null>;
  /** Un menu contextuel est ouvert par-dessus : souris et clavier sont pour lui. */
  isSuspended?: boolean;
}

/**
 * Comportement commun à tous les menus ouverts : clavier, fermeture au clic
 * extérieur ou quand le navigateur perd le focus, et retour du focus là où il
 * était (zone de texte, liste de fichiers...) à la fermeture.
 */
export const useMenuBehavior = (menuRef: RefObject<HTMLElement | null>, options: MenuBehaviorOptions): void => {
  const latest = useRef(options);
  latest.current = options;

  useLayoutEffect(() => {
    const menu = menuRef.current;
    const previous = document.activeElement as HTMLElement | null;
    menu?.focus({ preventScroll: true });

    return () => {
      if (menu?.contains(document.activeElement)) previous?.focus({ preventScroll: true });
    };
  }, [menuRef]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || latest.current.triggerRef?.current?.contains(target)) return;
      if (latest.current.isSuspended && (event.target as Element).closest('[data-popup]')) return;
      latest.current.close();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (latest.current.isSuspended) return;
      if (!menuRef.current || !handleMenuKey(event, menuRef.current, latest.current)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const handleBlur = () => latest.current.close();

    // Phase de capture : la touche ne doit pas atteindre l'application dessous.
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('blur', handleBlur);
    };
  }, [menuRef]);
};
