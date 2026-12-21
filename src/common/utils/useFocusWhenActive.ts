import { RefObject, useEffect } from 'react';
import { useWindowsStore } from '@/common/stores/windowsStore';

/**
 * Donne le focus à `ref` quand la fenêtre devient active, pour que ses raccourcis
 * clavier répondent ; et quand `content` change, car l'élément qui l'avait a pu disparaître.
 */
export const useFocusWhenActive = (windowId: string, ref: RefObject<HTMLElement>, content?: unknown): void => {
  const isActive = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isActive));
  useEffect(() => {
    const element = ref.current;
    if (isActive && !element?.contains(document.activeElement)) element?.focus({ preventScroll: true });
  }, [isActive, ref, content]);
};
