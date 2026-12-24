/** Vitesse d'un pointeur, lissée. */
export class Tracker {
  x = -1000;
  y = -1000;
  vx = 0;
  vy = 0;
  stillFor = 0;
  private last = { x: -1000, y: -1000 };

  update(step: number): void {
    const keep = Math.exp(-step * 18);
    const isNew = this.last.x < -500;
    this.vx = isNew ? 0 : this.vx * keep + ((this.x - this.last.x) / step) * (1 - keep);
    this.vy = isNew ? 0 : this.vy * keep + ((this.y - this.last.y) / step) * (1 - keep);
    this.stillFor = this.x === this.last.x && this.y === this.last.y ? this.stillFor + step : 0;
    this.last = { x: this.x, y: this.y };
  }

  get speed(): number {
    return Math.hypot(this.vx, this.vy);
  }
}
