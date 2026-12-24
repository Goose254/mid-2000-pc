/** Dessins d'un programme sur sa surface. */
import type { Draw } from './protocol';

const BOLD = 1;
const CENTER = 2;
const RIGHT = 4;
/** Du haut du texte à sa ligne de base, en Tahoma 11. */
const ASCENT = 10;

const css = (color: number): string => `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;

export const paint = (context: CanvasRenderingContext2D, draw: Draw): void => {
  switch (draw.op) {
    case 'rect':
      context.fillStyle = css(draw.color);
      context.fillRect(draw.x, draw.y, draw.w, draw.h);
      return;
    case 'line': {
      // Un trait d'épaisseur impaire tombe au milieu des points.
      const shift = draw.width % 2 ? 0.5 : 0;
      context.strokeStyle = css(draw.color);
      context.lineWidth = draw.width;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(draw.x1 + shift, draw.y1 + shift);
      context.lineTo(draw.x2 + shift, draw.y2 + shift);
      context.stroke();
      return;
    }
    case 'ellipse':
      context.beginPath();
      context.ellipse(draw.x + draw.w / 2, draw.y + draw.h / 2, Math.abs(draw.w / 2), Math.abs(draw.h / 2), 0, 0, Math.PI * 2);
      if (draw.width > 0) {
        context.strokeStyle = css(draw.color);
        context.lineWidth = draw.width;
        context.stroke();
      } else {
        context.fillStyle = css(draw.color);
        context.fill();
      }
      return;
    case 'text':
      context.font = `${draw.style & BOLD ? 'bold ' : ''}11px "XP Tahoma 11", Tahoma, sans-serif`;
      context.textAlign = draw.style & CENTER ? 'center' : draw.style & RIGHT ? 'right' : 'left';
      context.fillStyle = css(draw.color);
      context.fillText(draw.text, draw.x, draw.y + ASCENT);
      return;
    case 'pixels':
      context.putImageData(new ImageData(draw.data, draw.w, draw.h), draw.x, draw.y);
  }
};
