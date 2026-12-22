import { useEffect, useRef } from 'react';
import { useWindowsStore } from '@/common/stores/windowsStore';

/**
 * Raccourcis d'une fenêtre, tant qu'elle est active. Une touche s'écrit comme dans les
 * menus : `F2`, `Ctrl+Z`. `isEnabled` les suspend pendant qu'une boîte est ouverte.
 */
export const useWindowKeys = (windowId: string, keys: Record<string, () => void>, isEnabled = true): void => {
  const isActive = useWindowsStore((state) => state.windows.some((window) => window.id === windowId && window.isActive));
  const latest = useRef(keys);
  latest.current = keys;
  useEffect(() => {
    if (!isActive || !isEnabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const name = event.key.length === 1 ? event.key.toUpperCase() : event.key;
      const action = latest.current[event.ctrlKey || event.metaKey ? `Ctrl+${name}` : name];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, isEnabled]);
};
