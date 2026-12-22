import { useEffect, useRef } from 'react';

/** Agit après `delay` ms ; tout repart quand `key` change, et `null` suspend. */
export const useDelay = (key: unknown, delay: number | null, run: () => void): void => {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    if (delay === null) return;
    const timer = window.setTimeout(() => latest.current(), delay);
    return () => window.clearTimeout(timer);
  }, [key, delay]);
};
