import { useEffect, useRef } from 'react';
import { useWindowsStore } from '@/common/stores/windowsStore';

/** Lettres soulignées des boutons du jeu, avec Alt. */
export const useAltKeys = (windowId: string, keys: Record<string, (() => void) | false>): void => {
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const action = latest.current[event.key.toUpperCase()];
      if (!event.altKey || !action || event.defaultPrevented) return;
      if (!useWindowsStore.getState().windows.some((window) => window.id === windowId && window.isActive)) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [windowId]);
};
