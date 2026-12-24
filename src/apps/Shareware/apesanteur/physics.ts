/**
 * Corps rigides en deux dimensions : des rectangles qui tournent, des gouttes,
 * et les quatre murs de l'écran. En pixels et en secondes ; aucun DOM ici.
 */
export interface Body {
  id: string;
  shape: 'box' | 'disc';
  /** Centre. */
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  spin: number;
  /** Demi-dimensions ; le rayon, deux fois, pour une goutte. */
  halfWidth: number;
  halfHeight: number;
  /** Tenu à la main : il pousse les autres, et rien ne le pousse. */
  isHeld: boolean;
  /** La souris est dessus : il se calme et se redresse. */
  isCalm: boolean;
}

/** Ce que rend un choc : 0 s'écrase, 1 repart aussi vite. */
const BOUNCE = 0.62;
/** Sur un sol, les petits rebonds s'éteignent. */
const QUIET_SPEED = 40;
const FRICTION = 0.35;
const ITERATIONS = 10;
/** Pas fixe du calcul. */
export const STEP = 1 / 120;
/** Recouvrement toléré, et part du reste corrigée à chaque pas. */
const SLOP = 0.6;
const CORRECTION = 0.25;
const TOP_SPEED = 3200;
/** Les gouttes : au-dessus de cette vitesse, un choc les éclate ; en dessous de cette taille, plus rien ne les coupe. */
const SPLASH_SPEED = 240;
const SMALLEST = 7;
const MOST_DROPS = 40;

interface Contact {
  one: Body;
  /** `null` : un mur. */
  other: Body | null;
  x: number;
  y: number;
  /** De `one` vers `other`. */
  nx: number;
  ny: number;
  depth: number;
  rebound: number;
  normal: number;
  tangent: number;
}

export interface Bump {
  /** Vitesse du choc. */
  speed: number;
  /** Surface du plus léger des deux. */
  size: number;
  isDrop: boolean;
}

const areaOf = ({ shape, halfWidth, halfHeight }: Body): number => (shape === 'disc' ? Math.PI * halfWidth ** 2 : 4 * halfWidth * halfHeight);
const inverseMass = (body: Body): number => (body.isHeld ? 0 : 1 / areaOf(body));
const inverseInertia = (body: Body): number => (body.isHeld ? 0 : 3 / (areaOf(body) * (body.halfWidth ** 2 + body.halfHeight ** 2)));
const reachOf = ({ halfWidth, halfHeight }: Body): number => Math.hypot(halfWidth, halfHeight);
const pairOf = (one: string, other: string): string => (one < other ? `${one}|${other}` : `${other}|${one}`);

const contact = (one: Body, other: Body | null, x: number, y: number, nx: number, ny: number, depth: number): Contact => ({ one, other, x, y, nx, ny, depth, rebound: 0, normal: 0, tangent: 0 });

/** Deux rectangles : la face la plus proche, et le côté de l'autre rogné à sa largeur. */
const boxes = (one: Body, other: Body): Contact[] => {
  const [dx, dy] = [other.x - one.x, other.y - one.y];
  let best = { separation: -Infinity, nx: 0, ny: 0, isWide: true, box: one };
  for (const box of [one, other]) {
    const peer = box === one ? other : one;
    const [cos, sin] = [Math.cos(box.angle), Math.sin(box.angle)];
    const [peerCos, peerSin] = [Math.cos(peer.angle), Math.sin(peer.angle)];
    for (const isWide of [true, false]) {
      const [ax, ay] = isWide ? [cos, sin] : [-sin, cos];
      const reach = (isWide ? box.halfWidth : box.halfHeight) + Math.abs(ax * peerCos + ay * peerSin) * peer.halfWidth + Math.abs(-ax * peerSin + ay * peerCos) * peer.halfHeight;
      const along = dx * ax + dy * ay;
      const separation = Math.abs(along) - reach;
      if (separation > 0) return [];
      // Une préférence pour la première face trouvée : elle ne change pas d'un pas à l'autre.
      if (separation > best.separation + 0.4) best = { separation, nx: ax * Math.sign(along || 1), ny: ay * Math.sign(along || 1), isWide, box };
    }
  }
  const { box, isWide, nx, ny } = best;
  const peer = box === one ? other : one;
  // Sortant de la face de référence.
  const [mx, my] = box === one ? [nx, ny] : [-nx, -ny];
  const [tx, ty] = [-my, mx];
  const faceDepth = isWide ? box.halfWidth : box.halfHeight;
  const faceHalf = isWide ? box.halfHeight : box.halfWidth;
  const [cos, sin] = [Math.cos(peer.angle), Math.sin(peer.angle)];
  const [wide, tall] = [mx * cos + my * sin, -mx * sin + my * cos];
  const facesWide = Math.abs(wide) > Math.abs(tall);
  const toward = -Math.sign(facesWide ? wide : tall);
  const [fx, fy] = facesWide ? [cos * toward, sin * toward] : [-sin * toward, cos * toward];
  const [center, side] = facesWide ? [peer.halfWidth, peer.halfHeight] : [peer.halfHeight, peer.halfWidth];
  let ends = [1, -1].map((sign) => ({ x: peer.x + fx * center - fy * side * sign, y: peer.y + fy * center + fx * side * sign }));
  for (const sign of [1, -1]) {
    const inside = ends.map(({ x, y }) => ((x - box.x) * tx + (y - box.y) * ty) * sign - faceHalf);
    if (inside[0] > 0 && inside[1] > 0) return [];
    if (inside[0] * inside[1] < 0) {
      const part = inside[0] / (inside[0] - inside[1]);
      const cut = { x: ends[0].x + (ends[1].x - ends[0].x) * part, y: ends[0].y + (ends[1].y - ends[0].y) * part };
      ends = inside[0] > 0 ? [cut, ends[1]] : [ends[0], cut];
    }
  }
  return ends.flatMap(({ x, y }) => {
    const depth = faceDepth - ((x - box.x) * mx + (y - box.y) * my);
    return depth >= 0 ? [contact(one, other, x, y, nx, ny, depth)] : [];
  });
};

/** Une goutte contre un rectangle. */
const dropOnBox = (drop: Body, box: Body): Contact[] => {
  const [cos, sin] = [Math.cos(box.angle), Math.sin(box.angle)];
  const [dx, dy] = [drop.x - box.x, drop.y - box.y];
  const [lx, ly] = [dx * cos + dy * sin, -dx * sin + dy * cos];
  const [cx, cy] = [Math.max(-box.halfWidth, Math.min(box.halfWidth, lx)), Math.max(-box.halfHeight, Math.min(box.halfHeight, ly))];
  let [nx, ny, depth] = [lx - cx, ly - cy, 0];
  const away = Math.hypot(nx, ny);
  if (away > drop.halfWidth) return [];
  if (away > 0) [nx, ny, depth] = [nx / away, ny / away, drop.halfWidth - away];
  else {
    // Avalée : elle ressort par le côté le plus proche.
    const [toSide, toEnd] = [box.halfWidth - Math.abs(lx), box.halfHeight - Math.abs(ly)];
    [nx, ny] = toSide < toEnd ? [Math.sign(lx || 1), 0] : [0, Math.sign(ly || 1)];
    depth = Math.min(toSide, toEnd) + drop.halfWidth;
  }
  return [contact(drop, box, box.x + cx * cos - cy * sin, box.y + cx * sin + cy * cos, -(nx * cos - ny * sin), -(nx * sin + ny * cos), depth)];
};

const drops = (one: Body, other: Body): Contact[] => {
  const [dx, dy] = [other.x - one.x, other.y - one.y];
  const away = Math.hypot(dx, dy) || 1e-6;
  const depth = one.halfWidth + other.halfWidth - away;
  return depth <= 0 ? [] : [contact(one, other, one.x + (dx / away) * one.halfWidth, one.y + (dy / away) * one.halfWidth, dx / away, dy / away, depth)];
};

/** La souris ne pousse que les gouttes : il faut pouvoir cliquer sur le reste. */
const isHandOnBox = (one: Body, other: Body): boolean => one.isHeld && one.shape === 'disc' && other.shape === 'box';

export const touching = (one: Body, other: Body): Contact[] => {
  if ((one.x - other.x) ** 2 + (one.y - other.y) ** 2 > (reachOf(one) + reachOf(other)) ** 2) return [];
  if (one.shape === 'box') return other.shape === 'box' ? boxes(one, other) : dropOnBox(other, one);
  return other.shape === 'box' ? dropOnBox(one, other) : drops(one, other);
};

export class World {
  bodies: Body[] = [];
  /** Pesanteur, en pixels par seconde au carré ; 0 dans la station. */
  gravity = 0;
  /** Chocs du dernier appel à `update`, pour le bruit. */
  bumps: Bump[] = [];
  time = 0;
  /** Paires qui se recouvraient déjà : elles se traversent jusqu'à ce qu'elles se séparent. */
  private readonly ghosts = new Set<string>();
  private rest = 0;
  private count = 0;

  constructor(public width: number, public height: number) {}

  get(id: string): Body | undefined {
    return this.bodies.find((body) => body.id === id);
  }

  add(id: string, shape: Body['shape'], x: number, y: number, halfWidth: number, halfHeight = halfWidth): Body {
    const body: Body = { id, shape, x, y, angle: 0, vx: 0, vy: 0, spin: 0, halfWidth, halfHeight, isHeld: false, isCalm: false };
    if (shape === 'box') for (const other of this.bodies) if (touching(body, other).length > 0) this.ghosts.add(pairOf(id, other.id));
    this.bodies.push(body);
    return body;
  }

  remove(id: string): void {
    this.bodies = this.bodies.filter((body) => body.id !== id);
    for (const pair of this.ghosts) if (pair.split('|').includes(id)) this.ghosts.delete(pair);
  }

  /** Une tasse de café, d'un bloc. */
  spill(x: number, y: number, vx: number, vy: number, radius: number): Body {
    this.count += 1;
    return Object.assign(this.add(`drop-${this.count}`, 'disc', x, y, radius), { vx, vy });
  }

  get drops(): Body[] {
    return this.bodies.filter(({ shape, isHeld }) => shape === 'disc' && !isHeld);
  }

  /** La pièce elle-même a bougé : ce qui flotte garde son élan, et les murs le rattrapent. */
  jolt(dvx: number, dvy: number): void {
    for (const body of this.bodies) {
      if (body.isHeld) continue;
      body.vx -= dvx;
      body.vy -= dvy;
    }
  }

  update(seconds: number): void {
    this.bumps = [];
    this.rest = Math.min(this.rest + seconds, 0.05);
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.step();
    }
  }

  private step(): void {
    this.time += STEP;
    for (const body of this.bodies) this.push(body);
    const contacts = this.contacts();
    this.solve(contacts);
    for (const body of this.bodies) {
      if (body.isHeld) continue;
      body.x += body.vx * STEP;
      body.y += body.vy * STEP;
      body.angle += body.spin * STEP;
    }
    for (const { one, other, nx, ny, depth } of contacts) {
      const [a, b] = [inverseMass(one), other ? inverseMass(other) : 0];
      if (a + b === 0) continue;
      const shift = (Math.max(0, depth - SLOP) * CORRECTION) / (a + b);
      one.x -= nx * shift * a;
      one.y -= ny * shift * a;
      if (!other) continue;
      other.x += nx * shift * b;
      other.y += ny * shift * b;
    }
    this.mixDrops(contacts);
  }

  /** Pesanteur, frottement de l'air, et le courant d'air de la station qui empêche tout de s'arrêter. */
  private push(body: Body): void {
    if (body.isHeld) return;
    if (this.gravity === 0) {
      body.vx += Math.sin(this.time * 0.23 + body.y / 210) * 7 * STEP;
      body.vy += Math.cos(this.time * 0.19 + body.x / 260) * 7 * STEP;
    } else body.vy += this.gravity * STEP;
    const calm = body.isCalm && this.gravity === 0;
    const slow = 1 - (calm ? 3.4 : 0.05) * STEP;
    body.vx *= slow;
    body.vy *= slow;
    if (calm) {
      const tilt = Math.atan2(Math.sin(body.angle), Math.cos(body.angle));
      body.spin += (-tilt * 26 - body.spin * 9) * STEP;
    } else body.spin *= 1 - (this.gravity === 0 ? 0.06 : 0.5) * STEP;
    const speed = Math.hypot(body.vx, body.vy);
    if (speed > TOP_SPEED) {
      body.vx *= TOP_SPEED / speed;
      body.vy *= TOP_SPEED / speed;
    }
    body.spin = Math.max(-14, Math.min(14, body.spin));
  }

  private contacts(): Contact[] {
    const found: Contact[] = [];
    const { bodies, ghosts } = this;
    for (let first = 0; first < bodies.length; first += 1) {
      const one = bodies[first];
      if (!one.isHeld) found.push(...this.walls(one));
      for (let second = first + 1; second < bodies.length; second += 1) {
        const other = bodies[second];
        if ((one.isHeld && other.isHeld) || isHandOnBox(one, other) || isHandOnBox(other, one)) continue;
        const touched = touching(one, other);
        if (ghosts.size > 0) {
          const pair = pairOf(one.id, other.id);
          if (ghosts.has(pair)) {
            if (touched.length === 0) ghosts.delete(pair);
            continue;
          }
        }
        found.push(...touched);
      }
    }
    return found;
  }

  private walls(body: Body): Contact[] {
    const { width, height } = this;
    const { x, y, halfWidth, halfHeight } = body;
    let corners = [{ x, y }];
    let margin = halfWidth;
    if (body.shape === 'box') {
      const reach = reachOf(body);
      if (x > reach && x < width - reach && y > reach && y < height - reach) return [];
      const [cos, sin] = [Math.cos(body.angle), Math.sin(body.angle)];
      corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([right, down]) => ({ x: x + right * halfWidth * cos - down * halfHeight * sin, y: y + right * halfWidth * sin + down * halfHeight * cos }));
      margin = 0;
    }
    return corners.flatMap((corner) => [
      ...(corner.x - margin < 0 ? [contact(body, null, corner.x - margin, corner.y, -1, 0, margin - corner.x)] : []),
      ...(corner.x + margin > width ? [contact(body, null, corner.x + margin, corner.y, 1, 0, corner.x + margin - width)] : []),
      ...(corner.y - margin < 0 ? [contact(body, null, corner.x, corner.y - margin, 0, -1, margin - corner.y)] : []),
      ...(corner.y + margin > height ? [contact(body, null, corner.x, corner.y + margin, 0, 1, corner.y + margin - height)] : []),
    ]);
  }

  /** Vitesse de rapprochement au point de contact, sur la normale et en travers. */
  private approach({ one, other, x, y, nx, ny }: Contact): [number, number] {
    let vx = one.vx - one.spin * (y - one.y);
    let vy = one.vy + one.spin * (x - one.x);
    if (other) {
      vx -= other.vx - other.spin * (y - other.y);
      vy -= other.vy + other.spin * (x - other.x);
    }
    return [vx * nx + vy * ny, -vx * ny + vy * nx];
  }

  private solve(contacts: Contact[]): void {
    const weights = contacts.map(({ one, other, x, y, nx, ny }) => {
      let [along, across] = [0, 0];
      for (const body of other ? [one, other] : [one]) {
        const [rx, ry] = [x - body.x, y - body.y];
        along += inverseMass(body) + inverseInertia(body) * (rx * ny - ry * nx) ** 2;
        across += inverseMass(body) + inverseInertia(body) * (rx * nx + ry * ny) ** 2;
      }
      return { along, across };
    });
    for (const each of contacts) {
      const [speed] = this.approach(each);
      each.rebound = speed > QUIET_SPEED ? speed * (each.one.shape === 'disc' ? 0.35 : BOUNCE) : 0;
      if (speed > QUIET_SPEED) this.bumps.push({ speed, size: Math.min(areaOf(each.one), each.other ? areaOf(each.other) : Infinity), isDrop: each.one.shape === 'disc' || each.other?.shape === 'disc' });
    }
    for (let turn = 0; turn < ITERATIONS; turn += 1) {
      contacts.forEach((each, index) => {
        const { along, across } = weights[index];
        if (along === 0) return;
        const [speed] = this.approach(each);
        const normal = Math.max(0, each.normal + (speed + each.rebound) / along);
        this.apply(each, normal - each.normal, 0);
        each.normal = normal;
        const [, slide] = this.approach(each);
        const limit = normal * FRICTION;
        const tangent = Math.max(-limit, Math.min(limit, each.tangent + slide / across));
        this.apply(each, 0, tangent - each.tangent);
        each.tangent = tangent;
      });
    }
  }

  /** Repousse `one` d'autant, et `other` à l'opposé. */
  private apply({ one, other, x, y, nx, ny }: Contact, normal: number, tangent: number): void {
    const [px, py] = [nx * normal - ny * tangent, ny * normal + nx * tangent];
    const change = (body: Body, sign: number) => {
      const mass = inverseMass(body);
      body.vx += sign * px * mass;
      body.vy += sign * py * mass;
      body.spin += sign * ((x - body.x) * py - (y - body.y) * px) * inverseInertia(body);
    };
    change(one, -1);
    if (other) change(other, 1);
  }

  /** Deux gouttes qui se touchent doucement n'en font plus qu'une ; un choc en fait plusieurs. */
  private mixDrops(contacts: Contact[]): void {
    const gone = new Set<string>();
    const isDrop = (body: Body | null): body is Body => body !== null && body.shape === 'disc' && !body.isHeld;
    for (const { one, other, normal, ...way } of contacts) {
      const drop = isDrop(one) ? one : other;
      if (!isDrop(drop) || gone.has(drop.id)) continue;
      const hit = normal * inverseMass(drop);
      if (isDrop(one) && isDrop(other)) {
        if (gone.has(other.id) || hit > SPLASH_SPEED) continue;
        const [big, small] = one.halfWidth >= other.halfWidth ? [one, other] : [other, one];
        const [a, b] = [areaOf(big), areaOf(small)];
        for (const key of ['x', 'y', 'vx', 'vy'] as const) big[key] = (big[key] * a + small[key] * b) / (a + b);
        big.halfWidth = Math.sqrt((a + b) / Math.PI);
        big.halfHeight = big.halfWidth;
        gone.add(small.id);
        continue;
      }
      if (hit < SPLASH_SPEED || drop.halfWidth < SMALLEST * 1.5 || this.drops.length >= MOST_DROPS) continue;
      const pieces = drop.halfWidth > 20 ? 4 : 2;
      const radius = drop.halfWidth / Math.sqrt(pieces);
      const [nx, ny] = drop === one ? [way.nx, way.ny] : [-way.nx, -way.ny];
      gone.add(drop.id);
      for (let index = 0; index < pieces; index += 1) {
        const spread = ((index + 0.5) / pieces - 0.5) * 2;
        // Elles partent le long de l'obstacle, en gerbe, sans se toucher.
        const [side, back] = [spread * hit * 0.55, hit * 0.18 * (1.3 - Math.abs(spread))];
        const shift = spread * pieces * radius * 1.06;
        this.spill(drop.x - ny * shift - nx * 4, drop.y + nx * shift - ny * 4, drop.vx - ny * side - nx * back, drop.vy + nx * side - ny * back, radius);
      }
    }
    for (const id of gone) this.remove(id);
  }
}
