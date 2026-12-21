import React, { useEffect, useRef } from 'react';
import styles from './player.module.scss';

import { getAnalyser, usePlayerStore } from '../playerStore';
import { VISUALIZATIONS } from '../visualizations';

/** Dessine le son en cours ; la dernière image reste affichée en pause. */
export const Visualization: React.FC<{ index: number }> = ({ index }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const draw = VISUALIZATIONS[index].create();
    let frame = 0;
    const animate = (time: number) => {
      frame = requestAnimationFrame(animate);
      const { clientWidth: width, clientHeight: height } = canvas;
      if (width === 0) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const analyser = getAnalyser();
      const { status } = usePlayerStore.getState();
      if (status === 'playing' && analyser) draw(context, width, height, analyser, time);
      else if (status === 'stopped') context.clearRect(0, 0, width, height);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [index]);

  return <canvas ref={canvasRef} className={styles.visualization} />;
};
