import { useEffect, useRef } from 'react';

import { position } from './player';

/** Appelle `draw` à chaque image : instant et temps écoulé, en secondes. */
export const useFrame = (draw: (now: number, elapsed: number) => void): void => {
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      latest.current(now / 1000, Math.min(0.1, Math.max(0, (now - last) / 1000)));
      last = now;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
};

/** Ce que montre le curseur de position : l'endroit tenu par la souris, ou celui du morceau. */
export interface Held {
  current: number | null;
}
export const shownPosition = (held: Held): number => held.current ?? position();
