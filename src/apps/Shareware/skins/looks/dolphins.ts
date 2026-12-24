/** Les dauphins des autoradios de l'époque : ils sautent sur les graves, dans un écran à points. */

/** Silhouette tournée vers la droite, de la queue au bec ; y monte. */
const OUTLINE: [x: number, y: number][] = [
  [0.52, -0.02], [0.41, 0.045], [0.34, 0.12], [0.2, 0.17], [0.05, 0.18], [-0.09, 0.37], [-0.12, 0.15], [-0.3, 0.07], [-0.42, 0.02], [-0.58, 0.17], [-0.51, 0],
  [-0.58, -0.15], [-0.42, -0.05], [-0.24, -0.08], [0, -0.13], [0, -0.3], [0.15, -0.12], [0.33, -0.09], [0.42, -0.06],
];
const LENGTH = 17;
const [JUMP_SECONDS, JUMP_WIDTH, JUMP_HEIGHT] = [1.15, 40, 15];
/** Un saut à la fois, ou deux quand ça tape fort. */
const REST = 0.45;

interface Dolphin {
  x: number;
  way: 1 | -1;
  born: number;
}
interface Drop {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

const isInside = (points: [number, number][], x: number, y: number): boolean => {
  let inside = false;
  for (let index = 0, last = points.length - 1; index < points.length; last = index, index += 1) {
    const [[x1, y1], [x2, y2]] = [points[index], points[last]];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
};

export class Pod {
  private dolphins: Dolphin[] = [];
  private drops: Drop[] = [];
  private lastJump = -Infinity;
  private wasLoud = false;

  constructor(
    private readonly width: number,
    /** Ligne de l'eau, comptée depuis le haut. */
    private readonly water: number
  ) {}

  /** Fait vivre la bande et appelle `dot(x, y, force)` pour chaque point allumé. */
  draw(now: number, elapsed: number, beat: number, dot: (x: number, y: number, force: number) => void): void {
    const isLoud = beat > 0.5;
    const most = beat > 0.72 ? 2 : 1;
    if (isLoud && !this.wasLoud && now - this.lastJump > REST && this.dolphins.length < most) this.jump(now);
    this.wasLoud = isLoud;
    this.dolphins = this.dolphins.filter((dolphin) => {
      const age = (now - dolphin.born) / JUMP_SECONDS;
      if (age >= 1) {
        this.splash(dolphin.x + dolphin.way * JUMP_WIDTH, 9);
        return false;
      }
      this.leap(dolphin, age, dot);
      return true;
    });
    this.drops = this.drops.filter((drop) => {
      drop.x += drop.dx * elapsed;
      drop.y += drop.dy * elapsed;
      drop.dy += 60 * elapsed;
      dot(Math.round(drop.x), Math.round(drop.y), 0.8);
      return drop.y < this.water + 1;
    });
  }

  private jump(now: number): void {
    this.lastJump = now;
    const way = Math.random() < 0.65 ? 1 : -1;
    const room = this.width - JUMP_WIDTH - 12;
    const x = 6 + Math.random() * room + (way === -1 ? JUMP_WIDTH : 0);
    this.dolphins.push({ x, way, born: now });
    this.splash(x, 6);
  }

  private splash(x: number, count: number): void {
    for (let index = 0; index < count; index += 1) this.drops.push({ x, y: this.water, dx: (Math.random() - 0.5) * 22, dy: -10 - Math.random() * 14 });
  }

  private leap({ x, way }: Dolphin, age: number, dot: (x: number, y: number, force: number) => void): void {
    const cx = x + way * age * JUMP_WIDTH;
    const cy = this.water + 3 - 4 * age * (1 - age) * JUMP_HEIGHT;
    const angle = Math.atan2(4 * (1 - 2 * age) * JUMP_HEIGHT, JUMP_WIDTH);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    // Le dos se cambre en l'air.
    const points = OUTLINE.map(([px, py]): [number, number] => {
      const bent = py - 0.5 * px * px;
      return [cx + way * (px * cos - bent * sin) * LENGTH, cy - (px * sin + bent * cos) * LENGTH];
    });
    for (let row = Math.floor(cy - LENGTH / 2); row <= cy + LENGTH / 2; row += 1) {
      if (row > this.water + 1) break;
      for (let column = Math.floor(cx - LENGTH / 2) - 2; column <= cx + LENGTH / 2 + 2; column += 1) if (isInside(points, column, row)) dot(column, row, 1);
    }
  }
}
