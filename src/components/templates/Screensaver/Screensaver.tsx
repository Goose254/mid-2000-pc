import React, { useEffect, useRef, useState } from 'react';
import styles from './Screensaver.module.scss';

import { useDisplayStore } from '@/common/stores/displayStore';
import { useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { useSystemStore } from '@/common/stores/systemStore';
import { tried } from '@/common/tips/triedStore';
import { ACTIVITY, useIdle } from '@/common/utils/useIdle';
import { availableSavers } from './savers';
import { ScreensaverCanvas } from './ScreensaverCanvas';

/** Mouvement de souris, en pixels, en deçà duquel l'écran de veille reste. */
const WAKE_DISTANCE = 8;

/**
 * Écran de veille du Bureau : il démarre après l'attente choisie, ou tout de
 * suite avec « Aperçu », et s'arrête à la première touche ou au premier
 * mouvement.
 */
export const Screensaver: React.FC = () => {
  const { screensaver: chosen, screensaverDelay, lockOnResume, marqueeText } = useDisplayStore((state) => state.settings);
  const programs = useInstalledProgramsStore((state) => state.settings.programs);
  /** Son programme désinstallé, il n'y a plus rien à lancer. */
  const screensaver = chosen && availableSavers(programs).includes(chosen) ? chosen : null;
  const preview = useSystemStore((state) => state.screensaverPreview);
  const [isIdle, setIsIdle] = useState(false);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const saver = preview ?? (isIdle ? screensaver : null);
  const isRunning = saver !== null;

  useEffect(() => {
    useSystemStore.setState({ isScreensaverRunning: isRunning });
    return () => useSystemStore.setState({ isScreensaverRunning: false });
  }, [isRunning]);

  useEffect(() => {
    if (saver === 'marquee') tried('texte-defilant');
    if (saver === 'pipes') tried('tuyaux-3d');
  }, [saver]);

  useIdle(isRunning || screensaver === null ? null : screensaverDelay, () => setIsIdle(true));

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
