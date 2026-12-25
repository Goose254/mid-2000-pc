import React, { useEffect, useRef } from 'react';
import styles from './writer.module.scss';

const SIZE = 144;
const TRACKS = 80;
/** Deux faces de dix-huit secteurs : une piste les montre bout à bout. */
const SECTORS = 36;
const OUTER = 62;
const INNER = 27;
const HUB = 17;
/** Tours par seconde ; un vrai lecteur en fait cinq, et l'on n'y verrait rien. */
const SPEED = 0.45;

/** Une couleur par famille de fichiers : la disquette montre ce qu'elle contient. */
const TINTS: [owner: RegExp, color: string][] = [
  [/^KERNEL/, '#e8622c'],
  [/^(DRIVERS|LIB)\//, '#4b82d8'],
  [/^(GAMES|DEMOS|3D)\//, '#62b544'],
  [/^NETWORK\//, '#9a6bd0'],
  [/^(MEDIA|FONTS)\/|\.PNG$/, '#e2b02c'],
  [/^DEVELOP\//, '#33a8a4'],
  [/^JULIEN/, '#ff5fae'],
];
const SYSTEM_SECTORS = 33;
const tintOf = (owner: string | null, sector: number): string =>
  owner === null ? (sector < SYSTEM_SECTORS ? '#f4ecd8' : '#5a4d43') : TINTS.find(([family]) => family.test(owner))?.[1] ?? '#c4b8a6';

interface DiscProps {
  /** À qui est chaque secteur ; `null` pour une disquette dont on ne sait rien. */
  owners: (string | null)[] | null;
  /** Secteurs déjà écrits. */
  written: number;
  /** Secteur sous la tête, si le lecteur tourne. */
  head: number | null;
  isMissing: boolean;
}

/** La disquette dans son lecteur, boîtier ouvert : les pistes s'y colorent une à une, sous la tête. */
export const Disc: React.FC<DiscProps> = ({ owners, written, head, isMissing }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surface = useRef<{ canvas: HTMLCanvasElement; done: number; owners: DiscProps['owners'] } | null>(null);
  const latest = useRef({ owners, written, head });
  latest.current = { owners, written, head };
  const isSpinning = head !== null;
  /** À l'arrêt, une seule image suffit, refaite si la disquette change. */
  const still = isSpinning ? null : written;

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const scale = Math.max(2, Math.ceil(window.devicePixelRatio));
    context.canvas.width = context.canvas.height = SIZE * scale;
    context.scale(scale, scale);
    let frame = 0;

    /** Peint les secteurs écrits depuis la dernière fois sur le disque lui-même, qui tourne ensuite d'un bloc. */
    const paint = (): HTMLCanvasElement => {
      const { owners: map, written: count } = latest.current;
      if (!surface.current || surface.current.owners !== map || surface.current.done > count) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SIZE * scale;
        const pen = canvas.getContext('2d')!;
        pen.scale(scale, scale);
        pen.translate(SIZE / 2, SIZE / 2);
        pen.fillStyle = '#4a3b30';
        pen.beginPath();
        pen.arc(0, 0, OUTER + 3, 0, Math.PI * 2);
        pen.fill();
        surface.current = { canvas, done: 0, owners: map };
      }
      const { canvas, done } = surface.current;
      const pen = canvas.getContext('2d')!;
      const width = (OUTER - INNER) / TRACKS;
      pen.lineWidth = width + 0.35;
      for (let sector = done; map && sector < count; sector += 1) {
        const [track, place] = [Math.floor(sector / SECTORS), sector % SECTORS];
        pen.strokeStyle = tintOf(map[sector], sector);
        pen.beginPath();
        pen.arc(0, 0, OUTER - (track + 0.5) * width, (place / SECTORS) * Math.PI * 2, ((place + 1.06) / SECTORS) * Math.PI * 2);
        pen.stroke();
      }
      surface.current.done = map ? count : 0;
      return canvas;
    };

    const draw = (time: number) => {
      const disc = paint();
      const { head: at } = latest.current;
      context.clearRect(0, 0, SIZE, SIZE);
      context.save();
      context.translate(SIZE / 2, SIZE / 2);
      context.rotate(isSpinning ? (time / 1000) * SPEED * Math.PI * 2 : 0.4);
      context.drawImage(disc, -SIZE / 2, -SIZE / 2, SIZE, SIZE);
      // Le reflet reste en place, le moyeu tourne.
      context.fillStyle = '#c9ced8';
      context.beginPath();
      context.arc(0, 0, HUB, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#6b727e';
      context.fillRect(-4, -4, 8, 8);
      context.fillRect(8, -2, 6, 5);
      context.restore();
      const gloss = context.createConicGradient(0.6, SIZE / 2, SIZE / 2);
      [[0, 0], [0.12, 0.22], [0.24, 0], [0.5, 0], [0.62, 0.16], [0.74, 0], [1, 0]].forEach(([stop, light]) => gloss.addColorStop(stop, `rgb(255 255 255 / ${light})`));
      context.fillStyle = gloss;
      context.beginPath();
      context.arc(SIZE / 2, SIZE / 2, OUTER + 3, 0, Math.PI * 2);
      context.fill();
      if (at !== null) {
        const radius = OUTER - (Math.min(TRACKS - 1, Math.floor(at / SECTORS)) + 0.5) * ((OUTER - INNER) / TRACKS);
        const x = SIZE / 2 + radius;
        context.fillStyle = '#7d8592';
        context.fillRect(x, SIZE / 2 - 3, SIZE - x, 6);
        context.fillStyle = '#e8eaee';
        context.fillRect(x - 5, SIZE / 2 - 5, 10, 10);
        context.strokeStyle = '#3c424c';
        context.strokeRect(x - 5, SIZE / 2 - 5, 10, 10);
      }
      if (isSpinning) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [isSpinning, owners, still]);

  return <canvas ref={canvasRef} className={styles.disc} data-missing={isMissing ? '' : undefined} aria-hidden="true" />;
};
