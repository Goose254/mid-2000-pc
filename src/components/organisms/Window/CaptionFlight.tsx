import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { WindowGeometry } from '@/common/utils/windowGeometry';
import { CAPTION_FLIGHT_MS, CaptionPath } from './captionPath';
import styles from './Window.module.scss';

interface CaptionFlightProps extends CaptionPath {
  title: string;
  icon?: React.ReactNode;
}

const keyframe = ({ x, y, width }: WindowGeometry): Keyframe => ({ left: `${x}px`, top: `${y}px`, width: `${width}px` });

/**
 * Animation des fenêtres de Windows XP (`DrawAnimatedRects`) : la fenêtre ne
 * bouge ni ne s'efface, seule une barre de titre plate, sans boutons, file
 * d'un endroit à l'autre.
 */
export const CaptionFlight: React.FC<CaptionFlightProps> = ({ title, icon, from, to }) => {
  const ref = useRef<HTMLDivElement>(null);
  // Le trajet est fixé au départ : la barre des tâches peut changer entre-temps.
  const path = useRef([keyframe(from), keyframe(to)]);

  useLayoutEffect(() => {
    const animation = ref.current?.animate?.(path.current, { duration: CAPTION_FLIGHT_MS, fill: 'forwards' });
    return () => animation?.cancel();
  }, []);

  return createPortal(
    <div ref={ref} className={styles.captionFlight} style={{ left: from.x, top: from.y, width: from.width }} aria-hidden="true">
      {icon}
      <span>{title}</span>
    </div>,
    document.body
  );
};
