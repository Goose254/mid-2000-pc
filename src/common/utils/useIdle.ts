import { useEffect, useRef } from 'react';

export const ACTIVITY = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/** Appelle `onIdle` après `minutes` sans activité ; `null` arrête l'attente. */
export const useIdle = (minutes: number | null, onIdle: () => void): void => {
  const latest = useRef(onIdle);
  latest.current = onIdle;
  useEffect(() => {
    if (minutes === null) return;
    let timer = 0;
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => latest.current(), minutes * 60_000);
    };
    restart();
    ACTIVITY.forEach((type) => window.addEventListener(type, restart, true));
    return () => {
      window.clearTimeout(timer);
      ACTIVITY.forEach((type) => window.removeEventListener(type, restart, true));
    };
  }, [minutes]);
};
