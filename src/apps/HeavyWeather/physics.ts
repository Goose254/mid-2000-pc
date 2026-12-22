import {
  BALL_RADIUS, BUMPERS, DRAIN_Y, FLIPPER, FLIPPER_PIVOTS, HOLES, LANE_BALL, LANE_X, LIGHTHOUSE, MAELSTROM, RAILS, RAMP_ENTRANCE_X, RAMP_ENTRANCE_Y,
  RAMP_HALF_WIDTH, SENSORS, SPINNER_GUIDE, SPINNER_Y, TABLE_HEIGHT, TABLE_WIDTH, WALLS,
  type Disc, type EventKind, type Side, type Wall,
} from './table';

/** Pas fixe : à la vitesse maximale, la bille avance de moins d'un quart de son rayon et ne traverse rien. */
export const STEP = 1 / 1200;
const MAX_SPEED = 2300;
const GRAVITY = 700;
/** Pesanteur le long de z, bien plus forte que la pente du plateau. */
const RAIL_GRAVITY = 3800;
const ROLLING_DRAG = 0.12;
const PLUNGER_Y = LANE_BALL.y + BALL_RADIUS;
/** Course du ressort. */
export const PLUNGER_TRAVEL = 34;
const PLUNGER_SECONDS = 1.1;
/** Une bille presque immobile aussi longtemps, hors d'un batteur levé, est coincée. */
const STUCK_SECONDS = 3;

export interface Ball {
  isActive: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  /** Passerelle suivie, ou -1 ; `along` et `speed` y remplacent la position et la vitesse. */
  rail: number;
  along: number;
  speed: number;
  /** Trou qui la retient, ou -1. */
  hole: number;
  /** Détecteurs qu'elle recouvre, un bit chacun. */
  inside: number;
  /** Durée d'immobilité. */
  still: number;
  /** Le lancement part seul (bille rendue). */
  isAuto: boolean;
  wasInLane: boolean;
}

export interface Flipper {
  side: Side;
  angle: number;
  /** Vitesse de rotation, positive dans le sens des aiguilles d'une montre. */
  spin: number;
  isUp: boolean;
}

const newBall = (): Ball => ({
  isActive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, rail: -1, along: 0, speed: 0, hole: -1, inside: 0, still: 0, isAuto: false, wasInLane: false,
});

/** Billes, batteurs et ressort. Ne connaît ni score ni règle : prévient par `onEvent`. */
export class World {
  readonly balls: Ball[] = [newBall(), newBall(), newBall()];
  readonly flippers: Flipper[] = ([0, 1] as const).map((side) => ({ side, angle: FLIPPER.rest, spin: 0, isUp: false }));
  readonly drumsDown = [false, false, false];
  isMaelstromOpen = false;
  /** Poussée latérale du vent. */
  wind = 0;
  /** Tension du ressort, de 0 à 1. */
  pull = 0;
  isPulling = false;
  spinnerAngle = 0;
  spinnerSpeed = 0;

  constructor(
    private readonly onEvent: (kind: EventKind, index: number, ball: Ball) => void,
    private readonly random: () => number = Math.random
  ) {}

  /** Nombre de billes en jeu, celles que retient un trou comprises. */
  get activeBalls(): number {
    let count = 0;
    for (const ball of this.balls) if (ball.isActive) count += 1;
    return count;
  }

  clear(): void {
    for (const ball of this.balls) ball.isActive = false;
    this.pull = 0;
    this.isPulling = false;
  }

  /** Pose une bille sur le ressort. */
  serve(isAuto = false): Ball | null {
    const ball = this.balls.find((candidate) => !candidate.isActive);
    if (!ball) return null;
    this.place(ball, isAuto);
    return ball;
  }

  private place(ball: Ball, isAuto: boolean): void {
    // Deux billes servies coup sur coup ne se superposent pas.
    const queued = this.balls.filter((other) => other !== ball && other.isActive && other.x > LANE_X && other.y > LANE_BALL.y - 120).length;
    Object.assign(ball, newBall(), { isActive: true, x: LANE_BALL.x, y: LANE_BALL.y - queued * (2 * BALL_RADIUS + 2), isAuto, wasInLane: true });
  }

  /** Rend la bille retenue par un trou. */
  eject(hole: number): void {
    for (const ball of this.balls) {
      if (!ball.isActive || ball.hole !== hole) continue;
      ball.hole = -1;
      ball.vx = HOLES[hole].eject[0] * (0.92 + 0.16 * this.random());
      ball.vy = HOLES[hole].eject[1];
      // Sortie du trou avant d'être de nouveau sensible à lui.
      ball.x += Math.sign(ball.vx) * 4;
      ball.inside |= 1 << (24 + hole);
    }
  }

  nudge(dx: number, dy: number): void {
    for (const ball of this.balls) {
      if (!ball.isActive || ball.rail >= 0 || ball.hole >= 0) continue;
      ball.vx += dx;
      ball.vy += dy;
    }
  }

  step(dt = STEP): void {
    this.moveFlipper(this.flippers[0], dt);
    this.moveFlipper(this.flippers[1], dt);
    this.movePlunger(dt);
    this.moveSpinner(dt);
    for (const ball of this.balls) {
      if (!ball.isActive || ball.hole >= 0) continue;
      if (ball.rail >= 0) this.rideRail(ball, dt);
      else this.roll(ball, dt);
    }
    this.collideBalls();
  }

  private moveFlipper(flipper: Flipper, dt: number): void {
    const { rest, up, riseSpeed, fallSpeed } = FLIPPER;
    const before = flipper.angle;
    flipper.angle = flipper.isUp ? Math.max(up, before - riseSpeed * dt) : Math.min(rest, before + fallSpeed * dt);
    const turn = (flipper.angle - before) / dt;
    flipper.spin = flipper.side === 0 ? turn : -turn;
  }

  private movePlunger(dt: number): void {
    if (this.isPulling) {
      this.pull = Math.min(1, this.pull + dt / PLUNGER_SECONDS);
      return;
    }
    if (this.pull > 0) {
      this.launch(this.pull);
      this.pull = 0;
    }
    for (const ball of this.balls) {
      if (!ball.isActive || !ball.isAuto || ball.x < LANE_X || ball.y < LANE_BALL.y - 2) continue;
      ball.isAuto = false;
      ball.vy = -1500 + 120 * this.random();
    }
  }

  /** Une longue course lance plus fort ; au plus juste, la bille retombe devant les pavillons. */
  private launch(pull: number): void {
    for (const ball of this.balls) {
      if (ball.isActive && ball.x > LANE_X && ball.y > LANE_BALL.y - 6 && ball.rail < 0) ball.vy = -(260 + 1390 * pull) * (0.985 + 0.03 * this.random());
    }
  }

  private moveSpinner(dt: number): void {
    if (this.spinnerSpeed === 0) return;
    const before = Math.floor(this.spinnerAngle / Math.PI);
    this.spinnerAngle += this.spinnerSpeed * dt;
    this.spinnerSpeed *= 1 - 2 * dt;
    if (Math.abs(this.spinnerSpeed) < 2) this.spinnerSpeed = 0;
    if (Math.floor(this.spinnerAngle / Math.PI) !== before) this.onEvent('spin', 0, this.balls[0]);
  }

  private rideRail(ball: Ball, dt: number): void {
    const path = RAILS[ball.rail];
    let index = 1;
    while (index < path.at.length - 1 && path.at[index] < ball.along) index += 1;
    const span = path.at[index] - path.at[index - 1];
    const slope = (GRAVITY * (path.y[index] - path.y[index - 1]) - RAIL_GRAVITY * (path.z[index] - path.z[index - 1])) / span;
    ball.speed += slope * dt;
    ball.speed *= 1 - 0.1 * dt;
    // Un creux du chemin n'arrête jamais la bille.
    if (Math.abs(ball.speed) < 25 && Math.abs(slope) < 40) ball.speed = 25;
    ball.along += ball.speed * dt;

    if (ball.along <= 0) {
      const { rail } = ball;
      ball.rail = -1;
      ball.z = 0;
      ball.x = RAMP_ENTRANCE_X[rail];
      ball.y = RAMP_ENTRANCE_Y + 6;
      ball.vx = (this.random() - 0.5) * 60;
      ball.vy = Math.max(60, -ball.speed);
      return;
    }
    if (ball.along >= path.length) {
      const { rail } = ball;
      const last = path.at.length - 1;
      ball.rail = -1;
      ball.z = 0;
      ball.x = path.x[last];
      ball.y = path.y[last];
      ball.vx = 0;
      ball.vy = Math.min(260, ball.speed);
      this.onEvent('ramp', rail, ball);
      return;
    }
    const t = (ball.along - path.at[index - 1]) / span;
    ball.x = path.x[index - 1] + (path.x[index] - path.x[index - 1]) * t;
    ball.y = path.y[index - 1] + (path.y[index] - path.y[index - 1]) * t;
    ball.z = path.z[index - 1] + (path.z[index] - path.z[index - 1]) * t;
  }

  private roll(ball: Ball, dt: number): void {
    const isInLane = ball.x > LANE_X;
    ball.vy += GRAVITY * dt;
    if (!isInLane) ball.vx += this.wind * dt;
    const drag = 1 - ROLLING_DRAG * dt;
    ball.vx *= drag;
    ball.vy *= drag;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > MAX_SPEED) {
      ball.vx *= MAX_SPEED / speed;
      ball.vy *= MAX_SPEED / speed;
    }
    const fromY = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (isInLane && ball.y > PLUNGER_Y - BALL_RADIUS + this.pull * PLUNGER_TRAVEL) {
      ball.y = PLUNGER_Y - BALL_RADIUS + this.pull * PLUNGER_TRAVEL;
      if (ball.vy > 0) ball.vy *= ball.vy > 60 ? -0.25 : 0;
    }

    for (const wall of WALLS) this.hitWall(ball, wall);
    for (let index = 0; index < BUMPERS.length; index += 1) {
      if (this.hitDisc(ball, BUMPERS[index], 0.5, 430)) this.onEvent('bumper', index, ball);
    }
    this.hitDisc(ball, LIGHTHOUSE, 0.45, 0);
    this.hitFlipper(ball, this.flippers[0]);
    this.hitFlipper(ball, this.flippers[1]);
    this.sense(ball, fromY);
    if (ball.isActive) this.watch(ball, dt);
  }

  /** Rebond : amorti à faible vitesse, pour qu'une bille posée ne tremble pas. */
  private bounce(ball: Ball, nx: number, ny: number, normalSpeed: number, bounce: number): void {
    const soft = Math.min(1, Math.max(0, (-normalSpeed - 25) / 120));
    const impulse = -(1 + bounce * soft) * normalSpeed;
    ball.vx += impulse * nx;
    ball.vy += impulse * ny;
  }

  private hitWall(ball: Ball, wall: Wall): void {
    if (wall.event === 'drum' && this.drumsDown[wall.index]) return;
    const rx = ball.x - wall.ax;
    const ry = ball.y - wall.ay;
    const along = rx * wall.ux + ry * wall.uy;
    if (along < -BALL_RADIUS || along > wall.length + BALL_RADIUS) return;
    const height = rx * wall.nx + ry * wall.ny;
    if (height > BALL_RADIUS || height < -BALL_RADIUS) return;
    if (wall.oneWay && (height < 0 || ball.vx * wall.nx + ball.vy * wall.ny > 0)) return;

    const nearest = Math.min(wall.length, Math.max(0, along));
    let nx = rx - wall.ux * nearest;
    let ny = ry - wall.uy * nearest;
    const distance = Math.hypot(nx, ny);
    if (distance >= BALL_RADIUS) return;
    if (distance > 1e-6) {
      nx /= distance;
      ny /= distance;
    } else {
      nx = wall.nx;
      ny = wall.ny;
    }
    ball.x += nx * (BALL_RADIUS - distance);
    ball.y += ny * (BALL_RADIUS - distance);
    const normalSpeed = ball.vx * nx + ball.vy * ny;
    if (normalSpeed >= 0) return;
    this.bounce(ball, nx, ny, normalSpeed, wall.bounce);
    if (wall.event === 'sling') {
      // Côté élastique seulement : il pousse vers le milieu de la table.
      if (normalSpeed < -70 && (wall.index === 0 ? nx > 0.5 : nx < -0.5)) {
        ball.vx += nx * 420;
        ball.vy += ny * 420;
        this.onEvent('sling', wall.index, ball);
      }
    } else if (wall.event && normalSpeed < -60) {
      if (wall.event === 'drum') this.drumsDown[wall.index] = true;
      this.onEvent(wall.event, wall.index, ball);
    } else if (normalSpeed < -260) this.onEvent('wall', Math.min(9, Math.floor(-normalSpeed / 150)), ball);
  }

  private hitDisc(ball: Ball, disc: Disc, bounce: number, kick: number): boolean {
    let nx = ball.x - disc.x;
    let ny = ball.y - disc.y;
    const reach = disc.radius + BALL_RADIUS;
    const distance = Math.hypot(nx, ny);
    if (distance >= reach) return false;
    if (distance < 1e-6) {
      nx = 0;
      ny = 1;
    } else {
      nx /= distance;
      ny /= distance;
    }
    ball.x = disc.x + nx * reach;
    ball.y = disc.y + ny * reach;
    const normalSpeed = ball.vx * nx + ball.vy * ny;
    if (normalSpeed >= 0) return false;
    this.bounce(ball, nx, ny, normalSpeed, bounce);
    ball.vx += nx * kick;
    ball.vy += ny * kick;
    return true;
  }

  private hitFlipper(ball: Ball, flipper: Flipper): void {
    const { length, thick, thin } = FLIPPER;
    const [px, py] = FLIPPER_PIVOTS[flipper.side];
    const rx = ball.x - px;
    const ry = ball.y - py;
    if (rx * rx + ry * ry > (length + 20) ** 2) return;
    const ux = Math.cos(flipper.angle) * (flipper.side === 0 ? 1 : -1);
    const uy = Math.sin(flipper.angle);
    const along = Math.min(length, Math.max(0, rx * ux + ry * uy));
    const reach = BALL_RADIUS + thick + ((thin - thick) * along) / length;
    const cx = ux * along;
    const cy = uy * along;
    let nx = rx - cx;
    let ny = ry - cy;
    const distance = Math.hypot(nx, ny);
    if (distance >= reach || distance < 1e-6) return;
    nx /= distance;
    ny /= distance;
    ball.x += nx * (reach - distance);
    ball.y += ny * (reach - distance);
    // Vitesse du batteur au point touché.
    const wx = -flipper.spin * cy;
    const wy = flipper.spin * cx;
    const normalSpeed = (ball.vx - wx) * nx + (ball.vy - wy) * ny;
    if (normalSpeed < 0) this.bounce(ball, nx, ny, normalSpeed, 0.32);
  }

  /** Détecteurs, entrées des passerelles, trous et sortie de la table. */
  private sense(ball: Ball, fromY: number): void {
    if (ball.x < LANE_X) {
      if (ball.wasInLane) {
        ball.wasInLane = false;
        this.onEvent('enter', 0, ball);
      }
      if (ball.y > DRAIN_Y) {
        ball.isActive = false;
        this.onEvent('drain', 0, ball);
        return;
      }
      if (fromY > RAMP_ENTRANCE_Y && ball.y <= RAMP_ENTRANCE_Y) {
        for (let index = 0; index < RAILS.length; index += 1) {
          if (Math.abs(ball.x - RAMP_ENTRANCE_X[index]) > RAMP_HALF_WIDTH) continue;
          ball.rail = index;
          ball.along = 0.01;
          ball.speed = Math.hypot(ball.vx, ball.vy) * 0.96;
          ball.still = 0;
          return;
        }
      }
      if (ball.x < SPINNER_GUIDE[0][0] && (fromY - SPINNER_Y) * (ball.y - SPINNER_Y) <= 0 && fromY !== ball.y) this.spinnerSpeed = -ball.vy / 16;
    } else ball.wasInLane = true;

    for (let index = 0; index < SENSORS.length; index += 1) {
      const sensor = SENSORS[index];
      const isInside = Math.abs(ball.x - sensor.x) < sensor.radius && Math.abs(ball.y - sensor.y) < sensor.radius;
      const bit = 1 << index;
      if (isInside && !(ball.inside & bit)) {
        ball.inside |= bit;
        this.onEvent(sensor.event, sensor.index, ball);
      } else if (!isInside) ball.inside &= ~bit;
    }
    for (let index = 0; index < HOLES.length; index += 1) {
      const hole = HOLES[index];
      const bit = 1 << (24 + index);
      const distance = Math.hypot(ball.x - hole.x, ball.y - hole.y);
      if (distance > hole.radius + 6) ball.inside &= ~bit;
      if (distance > hole.radius || ball.inside & bit || (index === MAELSTROM && !this.isMaelstromOpen)) continue;
      ball.hole = index;
      ball.x = hole.x;
      ball.y = hole.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.still = 0;
      this.onEvent(hole.event, 0, ball);
      return;
    }
  }

  /** Dégage une bille coincée, puis la resserre si rien n'y fait ou si elle est sortie de la table. */
  private watch(ball: Ball, dt: number): void {
    const isOut = !(ball.x > -20 && ball.x < TABLE_WIDTH + 20 && ball.y > -20 && ball.y < TABLE_HEIGHT + 20);
    const isResting = (ball.x > LANE_X && ball.y > LANE_BALL.y - 60) || this.flippers[0].isUp || this.flippers[1].isUp;
    if (isOut) {
      this.place(ball, true);
      return;
    }
    if (isResting || Math.abs(ball.vx) + Math.abs(ball.vy) > 14) {
      ball.still = Math.max(0, ball.still - 2 * dt);
      return;
    }
    const before = ball.still;
    ball.still += dt;
    if (ball.still > 3 * STUCK_SECONDS) this.place(ball, true);
    else if (Math.floor(ball.still / STUCK_SECONDS) > Math.floor(before / STUCK_SECONDS)) {
      ball.vx += (this.random() - 0.5) * 260;
      ball.vy -= 160;
    }
  }

  private collideBalls(): void {
    for (let i = 0; i < 2; i += 1) {
      for (let j = i + 1; j < 3; j += 1) {
        const a = this.balls[i];
        const b = this.balls[j];
        if (!a.isActive || !b.isActive || a.rail >= 0 || b.rail >= 0 || a.hole >= 0 || b.hole >= 0) continue;
        let nx = b.x - a.x;
        let ny = b.y - a.y;
        const distance = Math.hypot(nx, ny);
        if (distance >= 2 * BALL_RADIUS || distance < 1e-6) continue;
        nx /= distance;
        ny /= distance;
        const push = BALL_RADIUS - distance / 2;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (closing >= 0) continue;
        const impulse = -0.95 * closing;
        a.vx -= impulse * nx;
        a.vy -= impulse * ny;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
      }
    }
  }
}
