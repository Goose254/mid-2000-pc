import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import styles from './dxDiag.module.scss';

import { Dialog } from '@/components/organisms/Dialog/Dialog';
import Logo from '@/assets/dxdiag/logo.png';
import { bounce, visibleFaces } from '../cube';

export type SceneName = 'rectangles' | 'bouncing' | 'fullscreen' | 'cube';

/** Durée de chaque scène, en secondes. */
const LENGTHS: Record<SceneName, number> = { rectangles: 3, bouncing: 5, fullscreen: 5, cube: 6 };

type Paint = (context: CanvasRenderingContext2D, seconds: number) => void;

/** Cadres noirs et blancs qui partent des bords de l'écran, directement par-dessus le bureau. */
const paintRectangles: Paint = (context, seconds) => {
  const { width, height } = context.canvas;
  const step = 16;
  const count = Math.min(Math.floor(seconds * 16), Math.floor(Math.min(width, height) / 2 / step));
  context.clearRect(0, 0, width, height);
  for (let index = 0; index < count; index += 1) {
    context.strokeStyle = (index + Math.floor(seconds * 4)) % 2 ? '#fff' : '#000';
    context.lineWidth = step / 2;
    const inset = index * step + step / 4;
    context.strokeRect(inset, inset, width - 2 * inset, height - 2 * inset);
  }
};

const paintBox: Paint = (context, seconds) => {
  const { width, height } = context.canvas;
  const size = Math.round(height / 6);
  context.fillStyle = '#000';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#fff';
  context.fillRect(Math.round(bounce(seconds * width * 0.45, width - size)), Math.round(bounce(seconds * height * 0.7, height - size)), size, size);
};

/** Morceaux par côté de face : chacun est posé à plat, l'ensemble suit la perspective. */
const PIECES = 8;

const paintCube =
  (texture: HTMLImageElement): Paint =>
  (context, seconds) => {
    const { width, height } = context.canvas;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#00007f';
    context.fillRect(0, 0, width, height);
    if (!texture.complete || !texture.naturalWidth) return;
    const unit = height / 5;
    const piece = texture.naturalWidth / PIECES;
    for (const { light, at } of visibleFaces(seconds * 1.3, 0.5 + Math.sin(seconds * 0.8) * 0.7)) {
      const place = (u: number, v: number) => {
        const [x, y] = at(u, v);
        return [width / 2 + x * unit, height / 2 + y * unit];
      };
      for (let row = 0; row < PIECES; row += 1) {
        for (let column = 0; column < PIECES; column += 1) {
          const [x, y] = place(column / PIECES, row / PIECES);
          const [right, rightY] = place((column + 1) / PIECES, row / PIECES);
          const [below, belowY] = place(column / PIECES, (row + 1) / PIECES);
          context.setTransform((right - x) / piece, (rightY - y) / piece, (below - x) / piece, (belowY - y) / piece, x, y);
          // Un rien plus grand : sans quoi des fils de fond passent entre les morceaux.
          context.drawImage(texture, column * piece, row * piece, piece, piece, 0, 0, piece + 0.6, piece + 0.6);
        }
      }
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = `rgb(0 0 0 / ${1 - light})`;
      context.beginPath();
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const [x, y] = place(u, v);
        context.lineTo(x, y);
      }
      context.fill();
    }
  };

/** Toile animée le temps d'une scène. */
const Animation: React.FC<{ name: SceneName; size: [number, number]; onEnd: (isComplete: boolean) => void }> = ({ name, size, onEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latestEnd = useRef(onEnd);
  latestEnd.current = onEnd;
  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const texture = new Image();
    texture.src = Logo;
    const paint = name === 'rectangles' ? paintRectangles : name === 'cube' ? paintCube(texture) : paintBox;
    const start = performance.now();
    let frame = 0;
    const step = () => {
      const seconds = (performance.now() - start) / 1000;
      if (seconds >= LENGTHS[name]) {
        latestEnd.current(true);
        return;
      }
      paint(context, seconds);
      frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [name]);
  return <canvas ref={canvasRef} width={size[0]} height={size[1]} role="img" aria-label={name} />;
};

/** Une scène d'un test : dans une fenêtre, sur le bureau ou en plein écran. Une touche l'interrompt. */
export const Scene: React.FC<{ windowId: string; name: SceneName; onEnd: (isComplete: boolean) => void }> = ({ windowId, name, onEnd }) => {
  const { t } = useTranslation('DxDiag');
  const latestEnd = useRef(onEnd);
  latestEnd.current = onEnd;
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      latestEnd.current(false);
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  if (name === 'bouncing') {
    return (
      <Dialog windowId={windowId} title={t('title')} onClose={() => onEnd(false)}>
        <div data-page="" className={styles.testWindow}>
          <Animation name={name} size={[320, 240]} onEnd={onEnd} />
        </div>
      </Dialog>
    );
  }
  const isOverDesktop = name === 'rectangles';
  return createPortal(
    <div className={isOverDesktop ? styles.overDesktop : styles.fullscreen}>
      <Animation name={name} size={isOverDesktop ? [window.innerWidth, window.innerHeight] : [640, 480]} onEnd={onEnd} />
    </div>,
    document.body
  );
};
