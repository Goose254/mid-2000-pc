import { useEffect, useRef, useState } from 'react';

const TICK_MS = 120;

/** Avancement de 0 à 1 en `duration` ms ; `onDone` part une seule fois, à la fin. */
export const useProgress = (isRunning: boolean, duration: number, onDone: () => void): number => {
  const [progress, setProgress] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    setProgress(0);
    if (!isRunning) return;
    const start = Date.now();
    const timer = setInterval(() => {
      const next = Math.min(1, (Date.now() - start) / duration);
      setProgress(next);
      if (next < 1) return;
      clearInterval(timer);
      done.current();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [isRunning, duration]);
  return progress;
};
