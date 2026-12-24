/** La pelote : elle rebondit sur ce qui porte la chatte. */
import type { Ledge } from './ledges';

const GRAVITY = 1900;
export const RADIUS = 9;

export class Ball {
  angle = 0;
  /** Tenue par la souris : elle ne tombe pas. */
  isHeld = false;
  bats = 0;
  /** Secondes depuis le dernier lancer. */
  age = 0;

  constructor(public x: number, public y: number, public vx: number, public vy: number) {}

  get isMoving(): boolean {
    return this.isHeld || Math.abs(this.vx) > 14 || Math.abs(this.vy) > 40;
  }

  /** On s'en lasse. */
  get isBoring(): boolean {
    return this.bats >= 9 || this.age > 30;
  }

  bat(facing: 1 | -1, random: () => number = Math.random): void {
    this.bats += 1;
    this.vx = facing * (180 + random() * 330);
    this.vy = -(170 + random() * 300);
  }

  throw(vx: number, vy: number): void {
    this.isHeld = false;
    this.vx = Math.max(-1300, Math.min(1300, vx));
    this.vy = Math.max(-1500, Math.min(1500, vy));
    this.age = 0;
    this.bats = 0;
  }

  update(step: number, ledges: Ledge[], width: number): void {
    if (this.isHeld) return;
    this.age += step;
    const before = this.y;
    this.vy = Math.min(1700, this.vy + GRAVITY * step);
    this.x += this.vx * step;
    this.y += this.vy * step;
    this.angle += (this.vx * step) / RADIUS;
    if (this.x < RADIUS || this.x > width - RADIUS) {
      this.x = Math.max(RADIUS, Math.min(width - RADIUS, this.x));
      this.vx *= -0.65;
    }
    if (this.vy < 0) return;
    const floor = ledges.filter(({ x, y, width: length }) => this.x >= x && this.x <= x + length && y >= before + RADIUS - 2 && y <= this.y + RADIUS).sort((one, other) => one.y - other.y)[0];
    if (!floor) return;
    this.y = floor.y - RADIUS;
    this.vy = this.vy > 130 ? -this.vy * 0.55 : 0;
    // Elle roule, puis s'arrête.
    this.vx *= Math.exp(-step * 1.6);
    if (Math.abs(this.vx) < 12) this.vx = 0;
  }
}
