/** Mouvement du cube : un ressort vers une face, ou la main qui le fait tourner. Angles en degrés. */

export const DESKS = 4;
const TURN = 360 / DESKS;
/** Vivacité du ressort (1/s) : un quart de tour prend un peu plus d'une demi-seconde. */
const EAGER = 10.5;
/** Recul au milieu d'un quart de tour : les arêtes ne doivent pas crever l'écran. */
const CLEARANCE = 0.36;
/** On regarde presque à la verticale, sans passer de l'autre côté. */
const MOST_PITCH = 86;
/** Un cube que personne n'a encore touché tourne tout seul, comme dans une vitrine. */
const SHOWCASE = 14;
const LOOK = { pitch: -15, distance: 0.92 };

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
export const deskOf = (turns: number): number => ((Math.round(turns) % DESKS) + DESKS) % DESKS;

type Axis = 'yaw' | 'pitch' | 'distance';

export class Motion {
  yaw = 0;
  pitch = 0;
  /** 0 : la face remplit l'écran ; 1 : on voit le cube entier. */
  distance = 0;
  /** On regarde le cube de l'extérieur : il ne vise plus de face. */
  isAround = false;
  private isHeld = false;
  private isTouched = false;
  private spin = SHOWCASE;
  private speed = { yaw: 0, pitch: 0, distance: 0 };
  private aim = { yaw: 0, pitch: 0, distance: 0 };

  constructor(desk = 0) {
    this.yaw = this.aim.yaw = -desk * TURN;
  }

  /** Bureau qui nous fait face. */
  get desk(): number {
    return deskOf(-this.yaw / TURN);
  }

  /** Bureau où il s'arrêtera. */
  get aimedDesk(): number {
    return deskOf(-this.aim.yaw / TURN);
  }

  /** Recul de la caméra, en largeurs d'écran. */
  get stepBack(): number {
    return Math.max(this.distance, CLEARANCE * Math.abs(Math.sin((this.yaw * Math.PI) / TURN)));
  }

  get isSettled(): boolean {
    const isThere = (['yaw', 'pitch', 'distance'] as Axis[]).every((axis) => Math.abs(this[axis] - this.aim[axis]) < (axis === 'distance' ? 0.0015 : 0.06) && Math.abs(this.speed[axis]) < 1);
    return !this.isAround && isThere;
  }

  /** Des quarts de tour de plus ; ils s'additionnent si on insiste. */
  turn(by: number): void {
    this.aim.yaw -= by * TURN;
    this.isAround = false;
    Object.assign(this.aim, { pitch: 0, distance: 0 });
  }

  /** Va vers un bureau par le plus court chemin, et remplit l'écran. */
  enter(desk: number): void {
    const from = (this.isAround ? -this.yaw : -this.aim.yaw) / TURN;
    this.aim = { yaw: -(desk + DESKS * Math.round((from - desk) / DESKS)) * TURN, pitch: 0, distance: 0 };
    this.isAround = false;
    this.isHeld = false;
  }

  /** Recule pour voir tout le cube ; `spin` : ce qu'il tourne tout seul, en degrés par seconde. */
  look(spin = SHOWCASE): void {
    this.isAround = true;
    this.isTouched = false;
    this.spin = spin;
    Object.assign(this.aim, LOOK);
  }

  grab(): void {
    this.isAround = true;
    this.isHeld = true;
    this.isTouched = true;
    this.speed.yaw = this.speed.pitch = 0;
    this.aim.distance = Math.max(this.aim.distance, LOOK.distance * 0.75);
  }

  /** La main a bougé, en degrés. */
  drag(yaw: number, pitch: number): void {
    this.yaw += yaw;
    this.pitch = this.aim.pitch = clamp(this.pitch + pitch, -MOST_PITCH, MOST_PITCH);
  }

  /** Lâché, il continue sur son élan (degrés par seconde). */
  release(yaw: number, pitch: number): void {
    this.isHeld = false;
    this.speed.yaw = clamp(yaw, -900, 900);
    this.speed.pitch = clamp(pitch, -300, 300);
  }

  /** Molette : on s'approche ou on recule. */
  zoom(by: number): void {
    this.aim.distance = clamp(this.aim.distance + by, 0.35, 1.7);
  }

  update(step: number): void {
    if (this.isAround) {
      if (!this.isHeld) this.drift(step);
      this.pull('distance', step);
      return;
    }
    this.pull('yaw', step);
    this.pull('pitch', step);
    this.pull('distance', step);
  }

  private drift(step: number): void {
    const keep = Math.exp(-step * 1.7);
    const rest = this.isTouched ? 0 : -this.spin;
    this.speed.yaw = rest + (this.speed.yaw - rest) * keep;
    this.yaw += this.speed.yaw * step;
    if (!this.isTouched) {
      this.pull('pitch', step, EAGER * 0.5);
      return;
    }
    this.speed.pitch *= Math.exp(-step * 4);
    this.pitch = this.aim.pitch = clamp(this.pitch + this.speed.pitch * step, -MOST_PITCH, MOST_PITCH);
  }

  /** Ressort amorti juste ce qu'il faut : il arrive sans dépasser. */
  private pull(axis: Axis, step: number, eager = EAGER): void {
    this.speed[axis] += (eager ** 2 * (this.aim[axis] - this[axis]) - 2 * eager * this.speed[axis]) * step;
    this[axis] += this.speed[axis] * step;
  }
}
