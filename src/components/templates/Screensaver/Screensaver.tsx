import React, { useEffect, useRef, useState } from 'react';
import styles from './Screensaver.module.scss';

import { useDisplayStore } from '@/common/stores/displayStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { ScreensaverCanvas } from './ScreensaverCanvas';

const ACTIVITY = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
/** Mouvement de souris, en pixels, en deçà duquel l'écran de veille reste. */
const WAKE_DISTANCE = 8;

/**
 * Écran de veille du Bureau : il démarre après l'attente choisie, ou tout de
 * suite avec « Aperçu », et s'arrête à la première touche ou au premier
 * mouvement.
 */
export const Screensaver: React.FC = () => {
  const { screensaver, screensaverDelay, lockOnResume, marqueeText } = useDisplayStore((state) => state.settings);
  const preview = useSystemStore((state) => state.screensaverPreview);
  const [isIdle, setIsIdle] = useState(false);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const saver = preview ?? (isIdle ? screensaver : null);
  const isRunning = saver !== null;

  // Attente : toute activité remet le compteur à zéro.
  useEffect(() => {
    if (screensaver === null || isRunning) return;
    let timer = 0;
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsIdle(true), screensaverDelay * 60_000);
    };
    restart();
    ACTIVITY.forEach((type) => window.addEventListener(type, restart, true));
    return () => {
      window.clearTimeout(timer);
      ACTIVITY.forEach((type) => window.removeEventListener(type, restart, true));
    };
  }, [screensaver, screensaverDelay, isRunning]);

  // Réveil. L'évènement s'arrête là : le clic ne traverse pas jusqu'au Bureau.
  useEffect(() => {
    if (!isRunning) return;
    origin.current = null;
    const wake = (event: Event) => {
      if (event.type === 'pointermove') {
        const { clientX: x, clientY: y } = event as PointerEvent;
        origin.current ??= { x, y };
        if (Math.hypot(x - origin.current.x, y - origin.current.y) < WAKE_DISTANCE) return;
      }
      event.stopPropagation();
      if (event.type === 'keydown') event.preventDefault();
      setIsIdle(false);
      const system = useSystemStore.getState();
      if (system.screensaverPreview) system.previewScreensaver(null);
      else if (lockOnResume) system.lock();
    };
    ACTIVITY.forEach((type) => window.addEventListener(type, wake, { capture: true, passive: false }));
    return () => ACTIVITY.forEach((type) => window.removeEventListener(type, wake, { capture: true }));
  }, [isRunning, lockOnResume]);

  if (!saver) return null;
  return (
    <div className={styles.screensaver} data-popup="" data-screensaver={saver}>
      <ScreensaverCanvas saver={saver} text={marqueeText} width={window.innerWidth} height={window.innerHeight} />
    </div>
  );
};
