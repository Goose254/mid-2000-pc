import XPLogo from '@/assets/xp-boot-logo.png';
import type { ScreensaverId } from '@/common/stores/displayStore';

type Context = CanvasRenderingContext2D;

/** Dessine l'image suivante ; `time` et `step` en secondes. */
type Frame = (time: number, step: number) => void;

/** Prépare un écran de veille pour un canvas de `width` × `height`. */
type Saver = (ctx: Context, width: number, height: number, text: string) => Frame;

const random = (limit: number): number => Math.random() * limit;

/** Champ d'étoiles : on fonce à travers l'espace. */
const stars: Saver = (ctx, width, height) => {
  const field = Array.from({ length: 220 }, () => ({ x: random(2) - 1, y: random(2) - 1, z: random(1) }));
  return (_time, step) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    for (const star of field) {
      star.z -= step * 0.35;
      if (star.z <= 0.02) Object.assign(star, { x: random(2) - 1, y: random(2) - 1, z: 1 });
      const size = Math.max(1, ((1 - star.z) * width) / 320);
      ctx.fillRect(width / 2 + ((star.x / star.z) * width) / 2, height / 2 + ((star.y / star.z) * height) / 2, size, size);
    }
  };
};

/** Mystère : des polygones qui rebondissent et laissent une traînée. */
const curves: Saver = (ctx, width, height) => {
  const shapes = [0, 160].map((hue) => ({
    hue,
    points: Array.from({ length: 4 }, () => ({
      x: random(width),
      y: random(height),
      dx: (random(0.25) + 0.15) * width * (Math.random() < 0.5 ? -1 : 1),
      dy: (random(0.25) + 0.15) * width * (Math.random() < 0.5 ? -1 : 1),
    })),
    trail: [] as { x: number; y: number }[][],
  }));
  return (time, step) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.lineWidth = Math.max(1, width / 900);
    for (const { hue, points, trail } of shapes) {
      for (const point of points) {
        point.x += point.dx * step;
        point.y += point.dy * step;
        if (point.x < 0 || point.x > width) point.dx = Math.abs(point.dx) * (point.x < 0 ? 1 : -1);
        if (point.y < 0 || point.y > height) point.dy = Math.abs(point.dy) * (point.y < 0 ? 1 : -1);
      }
      trail.push(points.map(({ x, y }) => ({ x, y })));
      if (trail.length > 48) trail.shift();
      trail.forEach((shape, age) => {
        if (age % 6 !== trail.length % 6) return;
        ctx.strokeStyle = `hsl(${hue + time * 25} 100% 60% / ${(age + 6) / trail.length})`;
        ctx.beginPath();
        shape.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        ctx.stroke();
      });
    }
  };
};

/** Texte défilant, de droite à gauche. */
const marquee: Saver = (ctx, width, height, text) => {
  let x = width;
  let y = height / 2;
  return (_time, step) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.font = `bold ${height / 7}px 'Times New Roman', serif`;
    ctx.textBaseline = 'middle';
    x -= step * width * 0.18;
    if (x < -ctx.measureText(text).width) {
      x = width;
      y = height * (0.2 + random(0.6));
    }
    ctx.fillStyle = '#d42020';
    ctx.fillText(text, x, y);
  };
};

/** Le logo de Windows change de place de temps en temps. */
const logo: Saver = (ctx, width, height) => {
  const image = new Image();
  image.src = XPLogo;
  const size = { width: width * 0.24, height: width * 0.144 };
  const place = () => ({ x: random(width - size.width), y: random(height - size.height) });
  let position = place();
  let moved = 0;
  return (time) => {
    if (time - moved > 6) {
      moved = time;
      position = place();
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    const age = time - moved;
    ctx.globalAlpha = Math.max(0, Math.min(1, age, 6 - age));
    if (image.complete) ctx.drawImage(image, position.x, position.y, size.width, size.height);
    ctx.globalAlpha = 1;
  };
};

/** Tuyaux 3D : des tuyaux poussent dans une grille, puis tout recommence. */
const pipes: Saver = (ctx, width, height) => {
  const DEPTH = 9;
  const ROWS = 12;
  const COLUMNS = Math.round((ROWS * width) / height);
  const DIRECTIONS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  type Cell = [number, number, number];
  interface Part { from: Cell; to: Cell; hue: number; joint: boolean }

  let used = new Set<string>();
  let parts: Part[] = [];
  let pipe: { cell: Cell; direction: number; hue: number } | null = null;
  let count = 0;
  let pause = 0;
  let clock = 0;

  /** Position à l'écran et échelle d'un point de la grille. */
  const project = ([x, y, z]: Cell) => {
    const scale = 1 / (1 + z * 0.09);
    return {
      x: width / 2 + (((x - (COLUMNS - 1) / 2) * height) / ROWS) * 1.25 * scale,
      y: height / 2 + (((y - (ROWS - 1) / 2) * height) / ROWS) * 1.25 * scale,
      scale,
    };
  };
  const isFree = (cell: Cell) =>
    cell[0] >= 0 && cell[0] < COLUMNS && cell[1] >= 0 && cell[1] < ROWS && cell[2] >= 0 && cell[2] < DEPTH && !used.has(cell.join());
  const next = (cell: Cell, direction: number): Cell =>
    cell.map((value, axis) => value + DIRECTIONS[direction][axis]) as Cell;

  const grow = () => {
    if (!pipe) {
      const cell: Cell = [Math.floor(random(COLUMNS)), Math.floor(random(ROWS)), Math.floor(random(DEPTH))];
      if (!isFree(cell)) return;
      used.add(cell.join());
      const hue = random(360);
      pipe = { cell, direction: Math.floor(random(6)), hue };
      parts.push({ from: cell, to: cell, hue, joint: true });
      count += 1;
      return;
    }
    const { cell, hue } = pipe;
    const free = DIRECTIONS.map((_, direction) => direction).filter((direction) => isFree(next(cell, direction)));
    if (free.length === 0) {
      pipe = null;
      return;
    }
    const isStraight = free.includes(pipe.direction) && Math.random() > 0.3;
    const direction = isStraight ? pipe.direction : free[Math.floor(random(free.length))];
    const target = next(cell, direction);
    if (direction !== pipe.direction) parts.push({ from: cell, to: cell, hue, joint: true });
    parts.push({ from: cell, to: target, hue, joint: false });
    used.add(target.join());
    pipe = { cell: target, direction, hue };
    if (Math.random() < 0.012) pipe = null;
  };

  const radius = height / ROWS / 4.2;
  const drawPart = ({ from, to, hue, joint }: Part) => {
    const [a, b] = [project(from), project(to)];
    if (joint || (a.x === b.x && a.y === b.y)) {
      const size = radius * 1.45 * a.scale;
      const shade = ctx.createRadialGradient(a.x - size / 3, a.y - size / 3, size / 8, a.x, a.y, size);
      shade.addColorStop(0, `hsl(${hue} 90% 88%)`);
      shade.addColorStop(0.35, `hsl(${hue} 85% 52%)`);
      shade.addColorStop(1, `hsl(${hue} 85% 18%)`);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(a.x, a.y, size, 0, 2 * Math.PI);
      ctx.fill();
      return;
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const [nx, ny] = [-(b.y - a.y) / length, (b.x - a.x) / length];
    const [ra, rb] = [radius * a.scale, radius * b.scale];
    // Lumière en haut à gauche : le reflet est du côté qui y fait face.
    const side = nx + ny > 0 ? -1 : 1;
    const shade = ctx.createLinearGradient(a.x + nx * ra * side, a.y + ny * ra * side, a.x - nx * ra * side, a.y - ny * ra * side);
    shade.addColorStop(0, `hsl(${hue} 85% 38%)`);
    shade.addColorStop(0.28, `hsl(${hue} 90% 82%)`);
    shade.addColorStop(0.55, `hsl(${hue} 85% 46%)`);
    shade.addColorStop(1, `hsl(${hue} 85% 16%)`);
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * ra, a.y + ny * ra);
    ctx.lineTo(b.x + nx * rb, b.y + ny * rb);
    ctx.lineTo(b.x - nx * rb, b.y - ny * rb);
    ctx.lineTo(a.x - nx * ra, a.y - ny * ra);
    ctx.fill();
  };

  return (_time, step) => {
    clock += step;
    const isFull = count > 7 || used.size > COLUMNS * ROWS * DEPTH * 0.4;
    if (isFull && !pipe) {
      pause += step;
      if (pause > 2) {
        used = new Set();
        parts = [];
        count = 0;
        pause = 0;
      }
    }
    let hasGrown = parts.length === 0;
    for (; clock > 0.03; clock -= 0.03) {
      if (!isFull || pipe) grow();
      hasGrown = true;
    }
    if (!hasGrown) return;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    // Du plus loin au plus proche.
    [...parts].sort((a, b) => b.from[2] + b.to[2] - a.from[2] - a.to[2]).forEach(drawPart);
  };
};

const blank: Saver = (ctx, width, height) => () => {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
};

const SAVERS: Record<Exclude<ScreensaverId, 'aquarium'>, Saver> = { pipes, stars, curves, marquee, logo, blank };

/** Écrans de veille présents : ceux de Windows, et celui d'un programme installé. */
export const availableSavers = (programs: { id: string }[]): ScreensaverId[] => [
  ...(Object.keys(SAVERS) as ScreensaverId[]),
  ...(programs.some(({ id }) => id === 'aquarium') ? (['aquarium'] as const) : []),
];

/** Anime un écran de veille sur un canvas ; retourne de quoi l'arrêter. */
export const runSaver = (canvas: HTMLCanvasElement, id: ScreensaverId, text: string): (() => void) => {
  if (id === 'aquarium') {
    let isStopped = false;
    let stop = () => undefined as void;
    void import('@/apps/Shareware/aquarium/saver').then(({ runAquarium }) => {
      if (!isStopped) stop = runAquarium(canvas);
    });
    return () => {
      isStopped = true;
      stop();
    };
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => undefined;
  const drawFrame = SAVERS[id](ctx, canvas.width, canvas.height, text);
  const start = performance.now();
  let previous = start;
  let frame = 0;
  const loop = (now: number) => {
    drawFrame((now - start) / 1000, Math.min(0.1, (now - previous) / 1000));
    previous = now;
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
};
