/** Un morceau d'écran qui tombe : une copie figée du Bureau, rognée à sa forme. */
import { copyDesktop } from '../desktopCopy';
import type { Piece } from './grid';

/** Fait tomber un morceau ; `marks` : ce qu'on avait abîmé dessus. Rend quand il touche le bas de l'écran. */
export const dropPiece = ({ outline, center }: Piece, marks: HTMLCanvasElement, stage: HTMLElement): Promise<void> => {
  const desktop = document.querySelector<HTMLElement>('[data-desktop]');
  if (!desktop) return Promise.resolve();
  const [xs, ys] = [outline.map(({ x }) => x), outline.map(({ y }) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const { copy, settle } = copyDesktop(desktop, (element) => {
    const rect = element.getBoundingClientRect();
    // Une boîte vide peut porter des éléments placés ailleurs.
    return rect.width === 0 || rect.height === 0 || (rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top);
  });
  const piece = document.createElement('div');
  piece.inert = true;
  piece.style.cssText = `position:absolute;inset:0;pointer-events:none;will-change:transform;clip-path:polygon(${outline.map(({ x, y }) => `${x}px ${y}px`).join(',')});transform-origin:${center.x}px ${center.y}px`;
  const painted = document.createElement('canvas');
  const ratio = marks.width / stage.clientWidth;
  painted.width = Math.ceil((right - left) * ratio);
  painted.height = Math.ceil((bottom - top) * ratio);
  painted.getContext('2d')?.drawImage(marks, -left * ratio, -top * ratio);
  painted.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${right - left}px;height:${bottom - top}px;z-index:2147483647`;
  copy.append(painted);
  piece.append(copy);
  stage.append(piece);
  settle();

  const height = stage.clientHeight;
  const distance = height - top + 40;
  const side = Math.random() < 0.5 ? -1 : 1;
  // Il bascule, se décroche, puis tombe de plus en plus vite.
  const animation = piece.animate(
    [
      { transform: 'none', easing: 'ease-out' },
      { transform: `translateY(5px) rotate(${side * 1.6}deg)`, offset: 0.16, easing: 'cubic-bezier(.5, 0, .9, .55)' },
      { transform: `translate(${side * (10 + Math.random() * 50)}px, ${distance}px) rotate(${side * (8 + Math.random() * 34)}deg)` },
    ],
    { duration: 260 + Math.sqrt(distance) * 24, fill: 'forwards' },
  );
  return animation.finished.then(
    () => piece.remove(),
    () => piece.remove(),
  );
};
