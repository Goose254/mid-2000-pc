import { useEffect, useRef } from 'react';

const AWAKE = 'mid-2000-pc-awake';
export const ACTIVITY = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', AWAKE] as const;

/** Un spectacle en cours vaut un geste : ni écran de veille, ni écran éteint. */
export const keepAwake = (): void => void window.dispatchEvent(new Event(AWAKE));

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
