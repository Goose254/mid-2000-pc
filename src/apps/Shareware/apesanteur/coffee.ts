/** Dessine le café en apesanteur : des boules qui tremblent, s'étirent et s'aplatissent sur un sol. */
import type { Body, World } from './physics';

interface Look {
  /** Ampleur du tremblement, et où il en est. */
  shake: number;
  phase: number;
  vx: number;
  vy: number;
  flat: number;
}

const POINTS = 26;

export class Coffee {
  private readonly looks = new Map<string, Look>();
  private isBlank = true;

  draw(context: CanvasRenderingContext2D, world: World, step: number): void {
    const { width, height } = context.canvas;
    const { drops } = world;
    if (drops.length === 0 && this.isBlank) return;
    this.isBlank = drops.length === 0;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    const ratio = width / context.canvas.clientWidth;
    context.scale(ratio, ratio);
    for (const id of this.looks.keys()) if (!drops.some((drop) => drop.id === id)) this.looks.delete(id);
    for (const drop of drops) this.drop(context, world, drop, step);
  }

  private drop(context: CanvasRenderingContext2D, world: World, drop: Body, step: number): void {
    const { x, y, vx, vy, halfWidth: radius } = drop;
    const look = this.looks.get(drop.id) ?? { shake: 0.3, phase: Math.random() * 6, vx, vy, flat: 0 };
    this.looks.set(drop.id, look);
    look.shake = Math.min(0.34, look.shake + Math.hypot(vx - look.vx, vy - look.vy) * 0.0007) * Math.exp(-step * 1.5);
    look.phase += (step * 34) / Math.sqrt(radius);
    Object.assign(look, { vx, vy });
    const isResting = world.gravity !== 0 && Math.abs(vy) < 60 && (world.gravity > 0 ? y + radius > world.height - 4 : y - radius < 4);
    look.flat += (Number(isResting) - look.flat) * (1 - Math.exp(-step * 9));

    const speed = Math.hypot(vx, vy);
    const stretch = Math.min(0.35, speed / 2600);
    const direction = Math.atan2(vy, vx);
    context.save();
    context.translate(x, y + look.flat * radius * 0.5 * Math.sign(world.gravity));
    context.scale(1 + look.flat * 0.55, 1 - look.flat * 0.5);
    context.beginPath();
    const outline = Array.from({ length: POINTS }, (_, index) => {
      const angle = (index / POINTS) * Math.PI * 2;
      const wobble = 1 + look.shake * (Math.cos(2 * angle + look.phase) * 0.6 + Math.cos(3 * angle - look.phase * 1.6) * 0.4) + stretch * Math.cos(2 * (angle - direction)) * 0.5;
      return { x: Math.cos(angle) * radius * wobble, y: Math.sin(angle) * radius * wobble };
    });
    const middle = (index: number) => {
      const [one, other] = [outline[index % POINTS], outline[(index + 1) % POINTS]];
      return { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 };
    };
    const start = middle(0);
    context.moveTo(start.x, start.y);
    for (let index = 1; index <= POINTS; index += 1) {
      const [corner, end] = [outline[index % POINTS], middle(index)];
      context.quadraticCurveTo(corner.x, corner.y, end.x, end.y);
    }
    context.closePath();

    const body = context.createRadialGradient(-radius * 0.35, -radius * 0.4, radius * 0.1, 0, 0, radius * 1.25);
    body.addColorStop(0, '#9a6231');
    body.addColorStop(0.45, '#5c3214');
    body.addColorStop(0.85, '#2e1606');
    body.addColorStop(1, '#6b3f1b');
    context.shadowColor = 'rgb(0 0 0 / 38%)';
    context.shadowBlur = 9;
    context.shadowOffsetY = 5;
    context.fillStyle = body;
    context.fill();
    context.shadowColor = 'transparent';
    context.save();
    context.clip();
    // Le reflet de l'écran, et celui de la lampe.
    context.fillStyle = 'rgb(255 255 255 / 78%)';
    context.beginPath();
    context.ellipse(-radius * 0.38, -radius * 0.48, radius * 0.26, radius * 0.13, -0.6, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgb(255 205 140 / 42%)';
    context.lineWidth = Math.max(1, radius * 0.09);
    context.beginPath();
    context.arc(0, 0, radius * 0.82, 0.35, 1.45);
    context.stroke();
    context.restore();
    context.restore();
  }
}
