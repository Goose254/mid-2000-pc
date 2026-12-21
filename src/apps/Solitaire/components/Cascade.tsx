import React, { useEffect, useRef } from 'react';
import styles from './solitaire.module.scss';

import { CARD_HEIGHT, CARD_WIDTH, faceUrl } from '../cardArt';
import type { Table } from '../layout';

const GRAVITY = 0.4;
const BOUNCE = 0.8;

interface CascadeProps {
  table: Table;
  width: number;
  height: number;
  letters: string;
  onEnd: () => void;
}

/** Les cartes rebondissent hors du tapis en laissant leur trace, rois en tête. Un clic l'arrête. */
export const Cascade: React.FC<CascadeProps> = ({ table, width, height, letters, onEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef({ table, width, height, letters });
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const { table, width, height, letters } = startRef.current;
    context.scale(table.scale, table.scale);
    const floor = height / table.scale - CARD_HEIGHT;
    const right = width / table.scale;

    // Un roi de chaque couleur, puis les dames...
    const home = table.cards.filter(({ pile }) => pile.kind === 'foundation');
    const queue = home
      .map((placed, index) => ({ ...placed, order: 13 - (index % 13) }))
      .sort((a, b) => a.order - b.order || a.x - b.x);

    let isStopped = false;
    let frame = 0;
    const launch = () => {
      const next = queue.shift();
      if (!next || isStopped) {
        if (!isStopped) onEndRef.current();
        return;
      }
      const image = new Image();
      image.onload = () => {
        let { x, y } = next;
        let speedY = Math.random() * -4;
        const speedX = (Math.random() < 0.7 ? -1 : 1) * (2 + Math.random() * 5);
        const step = () => {
          if (isStopped) return;
          // Deux pas par image : la traîne reste serrée et l'animation vive.
          for (let index = 0; index < 2; index++) {
            context.drawImage(image, x, y, CARD_WIDTH, CARD_HEIGHT);
            x += speedX;
            y += speedY;
            speedY += GRAVITY;
            if (y > floor) {
              y = floor;
              speedY *= -BOUNCE;
            }
          }
          if (x < -CARD_WIDTH || x > right) launch();
          else frame = requestAnimationFrame(step);
        };
        step();
      };
      image.src = faceUrl(next.card, letters);
    };
    launch();
    return () => {
      isStopped = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.cascade} width={width} height={height} onClick={onEnd} />;
};
