import { useEffect, useRef } from 'react';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { HistoryStep, travellers } from './historyButtons';

/** Confie à une fenêtre les boutons « précédent » (-1) et « suivant » (1) de la souris. */
export const useHistoryButtons = (windowId: string, travel: (step: HistoryStep) => void): void => {
  const latest = useRef(travel);
  latest.current = travel;
  useEffect(() => {
    travellers.set(windowId, {
      travel: (step) => latest.current(step),
      activate: () => useWindowsStore.getState().bringToFront(windowId),
      isActive: () => useWindowsStore.getState().windows.some(({ id, isActive }) => id === windowId && isActive),
    });
    return () => void travellers.delete(windowId);
  }, [windowId]);
};
