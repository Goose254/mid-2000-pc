/** Le tambour du lave-linge : le linge tombe, la paroi le reprend, et l'eau suit la musique. */

export const RADIUS = 92;
/** Le linge retombe tant que la paroi ne le plaque pas : en dessous de cette vitesse, il culbute. */
const GRAVITY = 900;
const STEP = 1 / 120;
const GRIP = 9;

interface Garment {
  id: string;
  /** Rayon de la boule qu'il fait dans le tambour. */
  size: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  angle: number;
  spin: number;
}

/** Le linge, dessiné autour de son centre : couleur, puis tracé. */
const CLOTHES: Record<string, { size: number; parts: [color: string, path: string][] }> = {
  towel: { size: 19, parts: [['#f0b429', 'M-14-17Q0-13 14-17Q18 0 14 17Q0 13-14 17Q-18 0-14-17Z'], ['#fff3cf', 'M-15.4 7Q0 4 15.4 7L15 11.5Q0 8-15 11.5Z']] },
  jeans: { size: 19, parts: [['#274a86', 'M-11-18H11L14 18H3L0-6L-3 18H-14Z'], ['#d9a441', 'M-11-18H11L11.3-14.6H-11.3Z']] },
  shirt: { size: 20, parts: [['#2f7fe0', 'M-8-16L-20-10L-16-1L-11-4V16H11V-4L16-1L20-10L8-16Q0-9-8-16Z'], ['#ffe45c', 'M-5 1A5 5 0 1 1 5 1A5 5 0 1 1-5 1Z']] },
  hat: { size: 15, parts: [['#8b3fd1', 'M-14 8Q-14-12 0-13Q14-12 14 8Z'], ['#efe6fb', 'M-16 6H16V12.5H-16ZM-5-15A5 5 0 1 1 5-15A5 5 0 1 1-5-15Z']] },
  mitt: { size: 14, parts: [['#2fb5a8', 'M-10-14H10V10Q10 16 0 16Q-10 16-10 10Z'], ['#c8f2ec', 'M-10-14H10V-10.5H-10Z']] },
  briefs: { size: 16, parts: [['#ffffff', 'M-18-10H18V-4Q6-2 4 10H-4Q-6-2-18-4Z'], ['#e2393f', 'M-18-10H18V-7H-18ZM-9-3.5A1.7 1.7 0 1 1-5.6-3.5A1.7 1.7 0 1 1-9-3.5ZM5.6-3.5A1.7 1.7 0 1 1 9-3.5A1.7 1.7 0 1 1 5.6-3.5ZM-1.7 1.5A1.7 1.7 0 1 1 1.7 1.5A1.7 1.7 0 1 1-1.7 1.5Z']] },
  green: { size: 13, parts: [['#4aa53c', 'M-6-18H6V2Q6 6 11 8Q18 11 16 16Q14 19 8 18L-3 14Q-7 12-6 6Z']] },
  sock: { size: 13, parts: [['#ffffff', 'M-6-18H6V2Q6 6 11 8Q18 11 16 16Q14 19 8 18L-3 14Q-7 12-6 6Z'], ['#ff4d6d', 'M-6-15H6V-11H-6ZM-6-7H6V-3H-6ZM11 8Q18 11 16 16Q14 19 8 18Z']] },
};
/** Celle qui manque toujours à la fin. */
export const LOST = 'sock';

/** Ce que fait la machine : de l'eau jusqu'où, et à quelle vitesse tourne le tambour, en radians par seconde. */
export interface Cycle {
  water: number;
  speed: number;
}

export class Drum {
  garments: Garment[] = Object.entries(CLOTHES).map(([id, { size }], index) => ({ id, size, x: ((index % 4) - 1.5) * 26, y: 20 + (index % 3) * 14, dx: 0, dy: 0, angle: index * 1.9, spin: 0 }));
  angle = 0;
  speed = 0;
  private water = 0;
  private late = 0;
  private paths: Map<string, Path2D[]> | null = null;

  /** Fait passer le temps ; `jolt` secoue le linge sur les temps forts. */
  step(elapsed: number, { water, speed }: Cycle, jolt: number): void {
    this.speed += (speed - this.speed) * Math.min(1, elapsed * (Math.abs(speed) > Math.abs(this.speed) ? 1.6 : 3));
    this.water += (water - this.water) * Math.min(1, elapsed * 0.9);
    this.late = Math.min(0.05, this.late + elapsed);
    for (; this.late >= STEP; this.late -= STEP) this.move(jolt);
  }

  private move(jolt: number): void {
    this.angle += this.speed * STEP;
    const level = this.surface();
    for (const garment of this.garments) {
      const isWet = garment.y > level;
      garment.dy += GRAVITY * (isWet ? 0.62 : 1) * STEP;
      if (jolt > 0 && Math.hypot(garment.x, garment.y) > 30) garment.dy -= jolt * 34 * (0.5 + 0.5 * Math.sin(garment.angle * 3 + garment.size));
      const drag = isWet ? 0.985 : 0.998;
      garment.dx *= drag;
      garment.dy *= drag;
      garment.x += garment.dx * STEP;
      garment.y += garment.dy * STEP;
      garment.angle += garment.spin * STEP;

      const distance = Math.hypot(garment.x, garment.y);
      const room = RADIUS - garment.size * 0.82;
      if (distance > room) {
        const [nx, ny] = [garment.x / distance, garment.y / distance];
        [garment.x, garment.y] = [nx * room, ny * room];
        const out = garment.dx * nx + garment.dy * ny;
        const along = -garment.dx * ny + garment.dy * nx;
        const next = along + (this.speed * RADIUS - along) * GRIP * STEP * (1 + Math.min(3, Math.abs(this.speed) / 5));
        garment.dx = -ny * next - nx * Math.max(0, out) * 0.12;
        garment.dy = nx * next - ny * Math.max(0, out) * 0.12;
        garment.spin += (this.speed * 1.4 - garment.spin) * 0.06;
      }
    }
    // Deux pièces de linge ne tiennent pas au même endroit, mais elles se tassent.
    this.garments.forEach((one, index) => {
      for (const other of this.garments.slice(index + 1)) {
        const [dx, dy] = [other.x - one.x, other.y - one.y];
        const distance = Math.hypot(dx, dy) || 0.01;
        const overlap = (one.size + other.size) * 0.74 - distance;
        if (overlap <= 0) continue;
        const [nx, ny] = [dx / distance, dy / distance];
        const push = overlap * 0.22;
        one.x -= nx * push;
        one.y -= ny * push;
        other.x += nx * push;
        other.y += ny * push;
        const closing = (other.dx - one.dx) * nx + (other.dy - one.dy) * ny;
        if (closing >= 0) continue;
        one.dx += nx * closing * 0.45;
        one.dy += ny * closing * 0.45;
        other.dx -= nx * closing * 0.45;
        other.dy -= ny * closing * 0.45;
      }
    });
  }

  /** Hauteur de l'eau, depuis le centre. */
  private surface(): number {
    return RADIUS - this.water * RADIUS * 2;
  }

  /** Dessine le tambour autour de l'origine ; `waves` : la forme du son, à la surface de l'eau. */
  draw(pen: CanvasRenderingContext2D, now: number, waves: number[], isLit: boolean): void {
    this.paths ??= new Map(Object.entries(CLOTHES).map(([id, { parts }]) => [id, parts.map(([, path]) => new Path2D(path))]));
    pen.save();
    pen.beginPath();
    pen.arc(0, 0, RADIUS, 0, Math.PI * 2);
    pen.clip();
    this.drawSteel(pen);
    for (const { id, x, y, angle } of this.garments) {
      pen.save();
      pen.translate(x, y);
      pen.rotate(angle);
      pen.scale(1.16, 1.16);
      pen.lineWidth = 0.9;
      pen.strokeStyle = 'rgb(20 28 48 / 55%)';
      this.paths.get(id)!.forEach((path, index) => {
        pen.fillStyle = CLOTHES[id].parts[index][0];
        pen.fill(path);
        if (index === 0) pen.stroke(path);
      });
      pen.restore();
    }
    this.drawWater(pen, now, waves);
    if (!isLit) {
      pen.fillStyle = 'rgb(10 18 28 / 38%)';
      pen.fillRect(-RADIUS, -RADIUS, RADIUS * 2, RADIUS * 2);
    }
    pen.restore();
  }

  private drawSteel(pen: CanvasRenderingContext2D): void {
    const steel = pen.createRadialGradient(-20, -30, 10, 0, 0, RADIUS);
    steel.addColorStop(0, '#c3ccd3');
    steel.addColorStop(0.7, '#7d8890');
    steel.addColorStop(1, '#3d464d');
    pen.fillStyle = steel;
    pen.fillRect(-RADIUS, -RADIUS, RADIUS * 2, RADIUS * 2);
    const isFast = Math.abs(this.speed) > 9;
    for (const ring of [17, 32, 47, 62, 77]) {
      if (isFast) {
        // À l'essorage, les trous ne font plus que des cercles.
        pen.strokeStyle = 'rgb(35 42 50 / 34%)';
        pen.lineWidth = 3;
        pen.beginPath();
        pen.arc(0, 0, ring, 0, Math.PI * 2);
        pen.stroke();
        continue;
      }
      const count = Math.round(ring / 2.5);
      pen.fillStyle = '#2b333a';
      for (let hole = 0; hole < count; hole += 1) {
        const angle = this.angle + (hole / count) * Math.PI * 2 + ring;
        pen.beginPath();
        pen.arc(ring * Math.cos(angle), ring * Math.sin(angle), 1.8, 0, Math.PI * 2);
        pen.fill();
      }
    }
    // Les trois aubes qui remontent le linge.
    for (let blade = 0; blade < 3; blade += 1) {
      pen.save();
      pen.rotate(this.angle + (blade * Math.PI * 2) / 3);
      pen.fillStyle = isFast ? 'rgb(223 230 235 / 30%)' : '#dfe6eb';
      pen.beginPath();
      pen.moveTo(RADIUS + 2, -17);
      pen.quadraticCurveTo(RADIUS - 17, -5, RADIUS - 17, 0);
      pen.quadraticCurveTo(RADIUS - 17, 5, RADIUS + 2, 17);
      pen.fill();
      pen.restore();
    }
  }

  private drawWater(pen: CanvasRenderingContext2D, now: number, waves: number[]): void {
    if (this.water < 0.02) return;
    const level = this.surface();
    const at = (index: number): [number, number] => {
      const x = -RADIUS + (index / (waves.length - 1)) * RADIUS * 2;
      return [x, level + waves[index] * 13 + Math.sin(x * 0.06 + now * 2.4) * 2.2 - this.speed * x * 0.035];
    };
    pen.beginPath();
    pen.moveTo(-RADIUS, RADIUS);
    waves.forEach((_, index) => pen.lineTo(...at(index)));
    pen.lineTo(RADIUS, RADIUS);
    pen.fillStyle = 'rgb(120 200 240 / 40%)';
    pen.fill();
    // La mousse flotte dessus.
    pen.fillStyle = 'rgb(255 255 255 / 82%)';
    waves.forEach((_, index) => {
      const [x, y] = at(index);
      const size = 3.2 + 2.6 * Math.sin(index * 2.7 + now * 1.3) ** 2;
      pen.beginPath();
      pen.arc(x, y + 1, size, 0, Math.PI * 2);
      pen.fill();
    });
    pen.strokeStyle = 'rgb(255 255 255 / 60%)';
    pen.lineWidth = 0.8;
    for (let bubble = 0; bubble < 9; bubble += 1) {
      const life = (now * (0.22 + bubble * 0.03) + bubble * 0.37) % 1;
      const x = Math.sin(bubble * 4.1) * 70 + Math.sin(now * 2 + bubble) * 4;
      const y = RADIUS - life * (RADIUS - level);
      pen.beginPath();
      pen.arc(x, y, 1.6 + (bubble % 3), 0, Math.PI * 2);
      pen.stroke();
    }
  }
}
