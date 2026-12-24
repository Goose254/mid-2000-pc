/** Aquarium en écran de veille. Sans licence, on oublie de changer l'eau. */
import i18n from 'i18next';

import { formatNumber, linkAfter } from '@/apps/HomePage/engine/numbers';
import { sharewareOf } from '../catalog';
import { hasLicence } from '../licences';
import { sharewareText } from '../texts';
import { loadPictures, Painter } from './painter';
import { Tank, TANK_HEIGHT } from './tank';
import { tankVisits, tankWords } from './visits';

/** L'eau se trouble à partir de là, et l'on ne voit plus rien au bout d'une minute. */
const MURKY_FROM = 44;
const MURKY_AT = 60;

const paintMurk = (context: CanvasRenderingContext2D, width: number, height: number, murk: number): void => {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = `rgb(58 74 22 / ${murk * 0.95})`;
  context.fillRect(0, 0, width, height);
  if (murk < 1) return;
  const size = height / 22;
  const price = formatNumber(sharewareOf('aquarium').price, i18n.language);
  context.fillStyle = '#e6e8b0';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  sharewareText('aquarium.murky', { price: price + linkAfter(price, i18n.language) })
    .split('\n')
    .forEach((line, index, lines) => {
      context.font = `${index === 0 ? 'bold ' : ''}${index === 0 ? size * 1.3 : size}px "Trebuchet MS", sans-serif`;
      context.fillText(line, width / 2, height / 2 + (index - (lines.length - 1) / 2) * size * 1.7, width * 0.92);
    });
};

/** Anime le bac sur un canvas ; retourne de quoi l'arrêter. */
export const runAquarium = (canvas: HTMLCanvasElement): (() => void) => {
  const context = canvas.getContext('2d');
  let frame = 0;
  let isStopped = false;
  void loadPictures().then((pictures) => {
    if (!context || isStopped) return;
    const { width, height } = canvas;
    const tank = new Tank((width / height) * TANK_HEIGHT, tankVisits());
    const painter = new Painter(pictures, width, height, tankWords(i18n.language));
    const isPaid = hasLicence('aquarium');
    let last = performance.now();
    const loop = (now: number) => {
      tank.update(Math.min(0.05, (now - last) / 1000));
      last = now;
      const murk = isPaid ? 0 : Math.min(1, Math.max(0, (tank.time - MURKY_FROM) / (MURKY_AT - MURKY_FROM)));
      if (murk < 1) painter.draw(context, tank);
      if (murk > 0) paintMurk(context, width, height, murk);
      if (murk < 1) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
  });
  return () => {
    isStopped = true;
    cancelAnimationFrame(frame);
  };
};
