/** Le chantier : ce que fait chaque outil, image après image. */
import { dropPiece } from './debris';
import { CELL, Grid, Piece, Point } from './grid';
import { Find, FindId, FIND_SIZE } from './innards';
import * as sounds from './sounds';

export const TOOLS = ['hammer', 'saw', 'flame', 'termites', 'paint', 'sponge'] as const;
export type ToolId = (typeof TOOLS)[number];

/** Pour le devis. */
export interface Damage {
  hits: number;
  pieces: number;
  /** Longueur de trait de scie, en pixels. */
  sawn: number;
  /** Trous faits par le feu. */
  burnt: number;
  termites: number;
  splats: number;
  found: FindId[];
}

export const PAINTS = ['#e5322d', '#f28c1b', '#f7d21e', '#3bb54a', '#1e90d6', '#8e44ad', '#f25ca2'];

const SAW = 3;
const SPONGE = 34;
/** Deux coups plus proches que ça : le morceau entre les fêlures se détache. */
const WEAK = 74;
const MOST_TERMITES = 90;
const MOST_PARTICLES = 700;
/** Au-dessous, le morceau n'est plus qu'une poignée d'éclats. */
const SMALLEST_PIECE = 900;
const MOST_FALLING = 5;

type Kind = 'shard' | 'dust' | 'spark' | 'flame' | 'smoke' | 'foam' | 'drop' | 'bug';
interface Particle {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
}

interface Termite {
  x: number;
  y: number;
  angle: number;
  speed: number;
  life: number;
  /** Depuis le dernier coup de dents, en pixels. */
  walked: number;
  target: Point | null;
}

interface Drip {
  x: number;
  y: number;
  left: number;
  width: number;
  speed: number;
  color: string;
}

const between = (from: number, to: number): number => from + Math.random() * (to - from);
const distance = (one: Point, other: Point): number => Math.hypot(one.x - other.x, one.y - other.y);

/** Halo doux, réutilisé pour les flammes, la fumée et les brûlures. */
const makeGlow = (stops: [number, string][]): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return canvas;
};

interface Parts {
  /** Fêlures, brûlures et peinture. */
  marks: HTMLCanvasElement;
  /** Les trous : on y voit l'intérieur. */
  holes: HTMLCanvasElement;
  /** Tout ce qui bouge. */
  action: HTMLCanvasElement;
  /** Morceaux qui tombent. */
  debris: HTMLElement;
  innards: HTMLCanvasElement;
  finds: Find[];
  width: number;
  height: number;
  ratio: number;
  onFind: (find: Find) => void;
  onPaint: (color: string) => void;
  /** Le marteau part : le curseur s'anime. */
  onStrike: () => void;
}

export class Wreck {
  tool: ToolId = 'hammer';
  readonly damage: Damage = { hits: 0, pieces: 0, sawn: 0, burnt: 0, termites: 0, splats: 0, found: [] };

  private readonly marks: CanvasRenderingContext2D;
  private readonly holes: CanvasRenderingContext2D;
  private readonly action: CanvasRenderingContext2D;
  private readonly grid: Grid;
  private readonly inside: CanvasPattern;
  private readonly glows = {
    flame: makeGlow([[0, 'rgba(255,244,190,1)'], [0.25, 'rgba(255,190,60,.85)'], [0.6, 'rgba(240,80,10,.4)'], [1, 'rgba(180,20,0,0)']]),
    smoke: makeGlow([[0, 'rgba(60,58,56,.5)'], [0.6, 'rgba(50,48,46,.22)'], [1, 'rgba(40,38,36,0)']]),
    scorch: makeGlow([[0, 'rgba(12,8,5,.5)'], [0.5, 'rgba(26,14,6,.28)'], [1, 'rgba(50,26,8,0)']]),
  };

  private particles: Particle[] = [];
  private termites: Termite[] = [];
  private drips: Drip[] = [];
  private embers: { x: number; y: number; life: number; spread: number }[] = [];
  private impacts: Point[] = [];
  private readonly heat = new Map<number, number>();
  private pointer: Point = { x: 0, y: 0 };
  private last: Point = { x: 0, y: 0 };
  private stroke: Point[] = [];
  private isHeld = false;
  /** Depuis la dernière action de l'outil tenu. */
  private since = 0;
  private sinceCheck = 0;
  private needsCheck = false;
  private falling = 0;
  private color = 0;
  private isDrawn = false;

  constructor(private readonly parts: Parts) {
    const { width, height, ratio, innards } = parts;
    const contextOf = (canvas: HTMLCanvasElement) => {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const context = canvas.getContext('2d')!;
      context.scale(ratio, ratio);
      context.lineCap = 'round';
      context.lineJoin = 'round';
      return context;
    };
    this.marks = contextOf(parts.marks);
    this.holes = contextOf(parts.holes);
    this.action = contextOf(parts.action);
    this.grid = new Grid(width, height);
    this.inside = this.holes.createPattern(innards, 'no-repeat')!;
    this.inside.setTransform(new DOMMatrix().scale(1 / ratio));
    this.holes.fillStyle = this.inside;
    this.holes.strokeStyle = this.inside;
  }

  /** Part de l'écran qui n'est plus là. */
  get broken(): number {
    return this.grid.broken;
  }

  get isIntact(): boolean {
    const { hits, sawn, burnt, termites, splats } = this.damage;
    return hits + sawn + burnt + termites + splats === 0;
  }

  // --- La souris -------------------------------------------------------------

  down(point: Point): void {
    this.pointer = this.last = point;
    this.isHeld = true;
    this.since = 0;
    this.stroke = [point];
    if (this.tool === 'hammer') this.strike(point);
    else if (this.tool === 'termites') this.release(point);
    else if (this.tool === 'paint') {
      this.color = (this.color + 1) % PAINTS.length;
      this.parts.onPaint(PAINTS[this.color]);
      this.splat(point);
    } else if (this.tool === 'sponge') this.wipe(point, point);
    else if (this.tool === 'saw') this.cut(point, point);
  }

  move(point: Point): void {
    this.pointer = point;
    if (!this.isHeld) return;
    if (this.tool === 'saw') this.cut(this.last, point);
    else if (this.tool === 'sponge') this.wipe(this.last, point);
    if (this.tool === 'saw' && distance(this.stroke[this.stroke.length - 1], point) > 8) this.stroke.push(point);
    this.last = point;
  }

  up(): void {
    if (!this.isHeld) return;
    this.isHeld = false;
    sounds.setLoop('saw', 0);
    sounds.setLoop('flame', 0);
    if (this.tool === 'saw') this.closeStroke();
  }

  /** Tout remettre à neuf. */
  clean(): void {
    const { width, height } = this.parts;
    [this.marks, this.holes].forEach((context) => context.clearRect(0, 0, width, height));
    this.grid.clear();
    this.heat.clear();
    [this.termites, this.embers, this.drips, this.impacts] = [[], [], [], []];
  }

  dispose(): void {
    this.isHeld = false;
    sounds.silence();
    this.parts.debris.replaceChildren();
  }

  frame(step: number): void {
    this.useTool(step);
    this.burn(step);
    this.eat(step);
    this.run(step);
    this.sinceCheck += step;
    if (this.needsCheck && this.sinceCheck > 0.09) this.check();
    this.draw(step);
    sounds.setLoop('flame', this.isHeld && this.tool === 'flame' ? 0.5 : this.embers.length ? 0.12 : 0);
    sounds.setLoop('termites', this.termites.length ? Math.min(0.5, 0.12 + this.termites.length * 0.012) : 0);
  }

  // --- Percer ----------------------------------------------------------------

  private cutDisc(point: Point, radius: number): void {
    this.holes.beginPath();
    this.holes.arc(point.x, point.y, radius, 0, Math.PI * 2);
    this.holes.fill();
    this.grid.disc(point, radius);
    this.needsCheck = true;
  }

  private cutLine(from: Point, to: Point, radius: number): void {
    this.holes.lineWidth = radius * 2;
    this.holes.beginPath();
    this.holes.moveTo(from.x, from.y);
    this.holes.lineTo(to.x, to.y);
    this.holes.stroke();
    this.grid.line(from, to, radius);
    this.needsCheck = true;
  }

  private trace(context: CanvasRenderingContext2D, points: Point[]): void {
    context.beginPath();
    points.forEach(({ x, y }, index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
  }

  /** Ce qui ne tient plus à rien tombe. */
  private check(): void {
    this.needsCheck = false;
    this.sinceCheck = 0;
    const pieces = this.grid.takeLoose().sort((one, other) => other.area - one.area);
    pieces.forEach((piece) => this.let(piece));
    this.look();
  }

  private let(piece: Piece): void {
    const { outline, area, center } = piece;
    if (area >= SMALLEST_PIECE && this.falling < MOST_FALLING) {
      this.falling += 1;
      this.damage.pieces += 1;
      const size = Math.min(1, area / 160_000);
      void dropPiece(piece, this.parts.marks, this.parts.debris).then(() => {
        this.falling -= 1;
        sounds.crash(size);
        this.shake(2 + size * 7);
        for (let index = 0; index < 8 + size * 26; index += 1) this.add('shard', { x: center.x + between(-0.5, 0.5) * Math.sqrt(area) * 1.4, y: this.parts.height - 6 }, { vx: between(-260, 260), vy: between(-520, -160), life: 1.1, size: between(4, 12) });
      });
    } else for (let index = 0; index < Math.min(12, 2 + area / 90); index += 1) this.add('shard', center, { vx: between(-60, 60), vy: between(-40, 60), life: 1.4, size: between(3, 8) });
    this.trace(this.holes, outline);
    this.holes.lineWidth = CELL * 1.8;
    this.holes.fill();
    this.holes.stroke();
  }

  /** Une trouvaille se voit assez pour qu'on la reconnaisse. */
  private look(): void {
    const { finds, onFind } = this.parts;
    for (const find of finds) {
      if (this.damage.found.includes(find.id)) continue;
      let seen = 0;
      for (let at = 0; at < 25; at += 1) if (this.grid.isHole(find.x + ((at % 5) - 2) * (FIND_SIZE / 6), find.y + (Math.floor(at / 5) - 2) * (FIND_SIZE / 6))) seen += 1;
      if (seen < 16) continue;
      this.damage.found.push(find.id);
      sounds.found();
      onFind(find);
    }
  }

  private shake(strength: number): void {
    const jolt = () => `translate(${between(-strength, strength)}px, ${between(-strength, strength)}px)`;
    document.querySelector('[data-desktop]')?.animate([{ transform: 'none' }, { transform: jolt() }, { transform: jolt() }, { transform: jolt() }, { transform: 'none' }], 150);
  }

  // --- Les outils ------------------------------------------------------------

  /** Outils qui travaillent tant qu'on tient le bouton. */
  private useTool(step: number): void {
    if (!this.isHeld) return;
    this.since += step;
    const { tool, pointer } = this;
    if (tool === 'hammer' && this.since > 0.3) {
      this.since = 0;
      this.strike(pointer);
    } else if (tool === 'saw') {
      sounds.setLoop('saw', distance(this.last, this.stroke[this.stroke.length - 1]) > 1 ? 0.2 : 0.13);
      if (Math.random() < step * 40) this.add('dust', pointer, { vx: between(20, 160), vy: between(-120, 20), life: 0.7, size: between(1.5, 3.5), color: '#5c6068' });
    } else if (tool === 'flame') {
      for (let index = 0; index < 5; index += 1) this.add('flame', { x: pointer.x + between(-7, 7), y: pointer.y + between(-7, 7) }, { vx: between(-90, 60), vy: between(-250, -60), life: between(0.3, 0.75), size: between(14, 34) });
      if (Math.random() < step * 14) this.add('smoke', pointer, { vx: between(-40, 30), vy: between(-190, -110), life: 1.5, size: between(26, 46) });
      while (this.since > 0.035) {
        this.since -= 0.035;
        const [angle, reach] = [between(0, Math.PI * 2), Math.sqrt(Math.random()) * 27];
        this.scorch({ x: pointer.x + Math.cos(angle) * reach, y: pointer.y + Math.sin(angle) * reach - 6 }, 1);
      }
    } else if (tool === 'paint' && this.since > 0.12 && distance(pointer, this.stroke[this.stroke.length - 1]) > 26) {
      this.since = 0;
      this.stroke.push(pointer);
      this.splat(pointer);
    }
  }

  private strike(point: Point): void {
    this.parts.onStrike();
    this.termites = this.termites.filter((termite) => {
      if (distance(termite, point) > 30) return true;
      sounds.squash();
      this.stain(termite, 5, '#8b7a2a');
      return false;
    });
    if (this.grid.isHole(point.x, point.y)) {
      // Plus de vitre ici : le marteau tape sur la tôle.
      sounds.clang();
      for (let index = 0; index < 9; index += 1) this.add('spark', point, { vx: between(-260, 260), vy: between(-300, 60), life: 0.4, size: between(5, 11) });
      return;
    }
    this.damage.hits += 1;
    sounds.hit();
    this.shake(3);
    const weak = this.impacts.find((impact) => distance(impact, point) < WEAK);
    this.crack(point, between(78, 138));
    for (let index = 0; index < 12; index += 1) this.add('shard', point, { vx: between(-300, 300), vy: between(-420, 40), life: 1.6, size: between(3, 10) });
    if (!weak) {
      this.impacts.push(point);
      return;
    }
    // Le second coup finit le travail du premier : tout ce qui est entre les fêlures s'en va.
    this.impacts = this.impacts.filter((impact) => impact !== weak);
    const center = { x: (weak.x + point.x) / 2, y: (weak.y + point.y) / 2 };
    const corners = Math.round(between(9, 14));
    const reach = between(58, 104);
    const turn = between(0, Math.PI);
    const outline = Array.from({ length: corners }, (_, index) => {
      const angle = turn + ((index + between(-0.28, 0.28)) * Math.PI * 2) / corners;
      const length = reach * between(0.72, 1.18);
      return { x: center.x + Math.cos(angle) * length, y: center.y + Math.sin(angle) * length };
    });
    outline.forEach((corner, index) => this.cutLine(corner, outline[(index + 1) % corners], 1.6));
    this.check();
  }

  /** Un petit trou, des fêlures qui rayonnent, et des facettes qui accrochent la lumière. */
  private crack({ x, y }: Point, reach: number): void {
    const { marks } = this;
    const count = Math.round(between(9, 13));
    const turn = between(0, Math.PI * 2);
    const at = (angle: number, length: number): Point => ({ x: x + Math.cos(angle) * length, y: y + Math.sin(angle) * length });
    const rays = Array.from({ length: count }, (_, index) => {
      const angle = turn + (index * Math.PI * 2) / count + between(-0.18, 0.18);
      const length = reach * between(0.55, 1.15);
      const steps = Math.round(between(4, 6));
      return Array.from({ length: steps }, (__, step) => at(angle + between(-0.16, 0.16), (length * (step + 1)) / steps));
    });
    const lines: Point[][] = rays.map((ray) => [{ x, y }, ...ray]);
    rays.forEach((ray, index) => {
      const next = rays[(index + 1) % count];
      [0.95, 0.6, 0.3].forEach((chance, ring) => {
        if (ray[ring] && next[ring] && Math.random() < chance) lines.push([ray[ring], next[ring]]);
      });
      if (Math.random() < 0.6) {
        const from = ray[ray.length - 2];
        const angle = between(0, Math.PI * 2);
        lines.push([from, { x: from.x + Math.cos(angle) * reach * 0.22, y: from.y + Math.sin(angle) * reach * 0.22 }]);
      }
    });
    rays.forEach((ray, index) => {
      if (Math.random() > 0.75) return;
      this.trace(marks, [{ x, y }, ray[1], rays[(index + 1) % count][1]]);
      marks.globalAlpha = between(0.1, 0.3);
      marks.fillStyle = ['#fff', '#cfe3ff', '#000'][Math.floor(between(0, 3))];
      marks.fill();
    });
    const draw = (color: string, alpha: number, width: number, shift: number) => {
      marks.globalAlpha = alpha;
      marks.strokeStyle = color;
      marks.lineWidth = width;
      marks.beginPath();
      lines.forEach((line) => line.forEach((point, index) => (index ? marks.lineTo(point.x + shift, point.y + shift) : marks.moveTo(point.x + shift, point.y + shift))));
      marks.stroke();
    };
    draw('#000', 0.55, 1.3, 1.2);
    draw('#fff', 0.92, 1.1, 0);
    marks.globalAlpha = 1;
    const hole = Array.from({ length: 11 }, (_, index) => at((index * Math.PI * 2) / 11, reach * between(0.1, 0.19)));
    this.trace(this.holes, hole);
    this.holes.fill();
    this.grid.polygon(hole);
    this.needsCheck = true;
  }

  private cut(from: Point, to: Point): void {
    const isVoid = this.grid.isHole(to.x, to.y);
    this.cutLine(from, to, SAW);
    const length = distance(from, to);
    this.damage.sawn += length;
    for (let index = 0; index < Math.min(6, 1 + length / 9); index += 1)
      this.add(isVoid ? 'spark' : 'dust', to, { vx: between(30, 260), vy: between(-190, 60), life: between(0.4, 0.9), size: between(2, 5), color: Math.random() < 0.5 ? '#e8edf3' : '#5c6068' });
  }

  /** On s'arrête souvent un peu avant d'avoir fait le tour : la scie finit le trait. */
  private closeStroke(): void {
    const { stroke } = this;
    const finish = (end: Point, others: Point[]) => {
      const near = others.filter((point) => distance(point, end) < 34).sort((one, other) => distance(one, end) - distance(other, end))[0];
      if (near) this.cutLine(end, near, SAW);
    };
    if (stroke.length < 16) return;
    finish(stroke[stroke.length - 1], stroke.slice(0, -14));
    finish(stroke[0], stroke.slice(14));
  }

  /** Noircit ; à force, ça perce et ça continue de brûler tout seul un moment. */
  private scorch(point: Point, amount: number): void {
    const size = between(34, 66);
    this.marks.drawImage(this.glows.scorch, point.x - size / 2, point.y - size / 2, size, size);
    this.termites = this.termites.filter((termite) => {
      if (distance(termite, point) > 16) return true;
      this.add('smoke', termite, { vx: 0, vy: -90, life: 0.8, size: 16 });
      return false;
    });
    const key = Math.floor(point.y / 11) * 4096 + Math.floor(point.x / 11);
    const heat = (this.heat.get(key) ?? 0) + amount;
    this.heat.set(key, heat);
    if (heat < 5 || this.grid.isHole(point.x, point.y)) return;
    this.heat.delete(key);
    this.damage.burnt += 1;
    this.cutDisc(point, between(5, 11));
    if (this.embers.length < 60) this.embers.push({ ...point, life: between(0.8, 2.2), spread: amount > 1 ? 0 : 2 });
  }

  private burn(step: number): void {
    this.embers = this.embers.filter((ember) => {
      ember.life -= step;
      if (Math.random() < step * 34) this.add('flame', { x: ember.x + between(-6, 6), y: ember.y + between(-6, 4) }, { vx: between(-14, 14), vy: between(-90, -30), life: between(0.25, 0.55), size: between(8, 18) });
      if (Math.random() < step * 1.6) this.add('smoke', ember, { vx: between(-12, 12), vy: between(-90, -50), life: 1.4, size: between(14, 28) });
      if (ember.spread > 0 && Math.random() < step * 1.3) {
        ember.spread -= 1;
        // Le feu monte.
        const next = { x: ember.x + between(-18, 18), y: ember.y - between(4, 24) };
        for (let index = 0; index < 3; index += 1) this.scorch(next, 2);
      }
      return ember.life > 0;
    });
  }

  private release(point: Point): void {
    const icons = [...document.querySelectorAll('[data-icon-id]')].map((icon) => icon.getBoundingClientRect()).map((rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.35 }));
    const room = Math.max(0, MOST_TERMITES - this.termites.length);
    for (let index = 0; index < Math.min(7, room); index += 1) {
      this.damage.termites += 1;
      const target = icons.length && index % 2 === 0 ? icons[Math.floor(between(0, icons.length))] : null;
      this.termites.push({ x: point.x + between(-8, 8), y: point.y + between(-8, 8), angle: between(0, Math.PI * 2), speed: between(34, 62), life: between(40, 80), walked: 0, target });
    }
  }

  private eat(step: number): void {
    const { width, height } = this.parts;
    this.termites = this.termites.filter((termite) => {
      termite.life -= step;
      if (termite.life < 0) {
        // Repue : elle s'envole.
        this.add('bug', termite, { vx: between(-60, 60), vy: -150, life: 1.6, size: 0, angle: -Math.PI / 2 });
        return false;
      }
      if (termite.target) {
        const aim = Math.atan2(termite.target.y - termite.y, termite.target.x - termite.x);
        const gap = Math.atan2(Math.sin(aim - termite.angle), Math.cos(aim - termite.angle));
        termite.angle += Math.max(-3, Math.min(3, gap * 4)) * step;
        if (distance(termite, termite.target) < 12) termite.target = null;
      }
      termite.angle += between(-1, 1) * step * 7;
      const isFree = (angle: number) => {
        const [x, y] = [termite.x + Math.cos(angle) * 10, termite.y + Math.sin(angle) * 10];
        return x > 3 && y > 3 && x < width - 3 && y < height - 3 && !this.grid.isHole(x, y);
      };
      if (!isFree(termite.angle)) {
        const side = Math.random() < 0.5 ? 1 : -1;
        const turn = [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].find((change) => isFree(termite.angle + change * side));
        if (turn === undefined) {
          // Plus rien autour d'elle.
          this.add('bug', termite, { vx: 0, vy: 30, life: 2, size: 1, angle: termite.angle, spin: between(-6, 6) });
          return false;
        }
        termite.angle += turn * side;
        termite.target = null;
      }
      const stride = termite.speed * step;
      termite.x += Math.cos(termite.angle) * stride;
      termite.y += Math.sin(termite.angle) * stride;
      termite.walked += stride;
      if (termite.walked > 2.5) {
        termite.walked = 0;
        this.cutDisc(termite, between(2.6, 4));
      }
      return true;
    });
  }

  /** Une tache : un rond, et des bavures rondes tout autour. */
  private stain({ x, y }: Point, radius: number, color: string): void {
    const { marks } = this;
    marks.fillStyle = color;
    marks.beginPath();
    const blob = (at: number, reach: number, size: number) => {
      const [cx, cy] = [x + Math.cos(at) * reach, y + Math.sin(at) * reach];
      marks.moveTo(cx + size, cy);
      marks.arc(cx, cy, size, 0, Math.PI * 2);
    };
    blob(0, 0, radius * 0.8);
    if (radius > 8) for (let index = 0; index < 11; index += 1) blob((index * Math.PI * 2) / 11 + between(-0.2, 0.2), radius * between(0.55, 0.92), radius * between(0.2, 0.42));
    marks.fill();
  }

  private splat(point: Point): void {
    const color = PAINTS[this.color];
    const radius = between(20, 40);
    this.damage.splats += 1;
    sounds.splash();
    this.stain(point, radius, color);
    for (let index = 0; index < 14; index += 1) {
      const angle = between(0, Math.PI * 2);
      const length = radius * between(1.2, 2.4);
      // Les gouttes s'allongent en partant du choc.
      this.marks.save();
      this.marks.translate(point.x + Math.cos(angle) * length, point.y + Math.sin(angle) * length);
      this.marks.rotate(angle);
      this.marks.scale(between(1, 2.2), 1);
      this.stain({ x: 0, y: 0 }, between(1.6, 5.5), color);
      this.marks.restore();
    }
    // Un reflet : la peinture est encore fraîche.
    this.marks.globalAlpha = 0.35;
    this.stain({ x: point.x - radius * 0.35, y: point.y - radius * 0.4 }, radius * 0.16, '#fff');
    this.marks.globalAlpha = 1;
    for (let index = 0; index < between(2, 5); index += 1) this.drips.push({ x: point.x + between(-0.75, 0.75) * radius, y: point.y + radius * 0.4, left: between(26, 190), width: between(2.5, 7), speed: between(50, 130), color });
    for (let index = 0; index < 6; index += 1) this.add('drop', point, { vx: between(-220, 220), vy: between(-260, -20), life: 0.8, size: between(2, 5), color });
  }

  private run(step: number): void {
    const { marks } = this;
    this.drips = this.drips.filter((drip) => {
      const run = Math.min(drip.left, drip.speed * step);
      marks.strokeStyle = drip.color;
      marks.lineWidth = drip.width;
      marks.beginPath();
      marks.moveTo(drip.x, drip.y);
      drip.y += run;
      drip.left -= run;
      drip.speed *= Math.exp(-step * 0.5);
      marks.lineTo(drip.x, drip.y);
      marks.stroke();
      if (drip.left > 0) return true;
      marks.fillStyle = drip.color;
      marks.beginPath();
      marks.arc(drip.x, drip.y, drip.width * 0.8, 0, Math.PI * 2);
      marks.fill();
      return false;
    });
  }

  private wipe(from: Point, to: Point): void {
    [this.marks, this.holes].forEach((context) => {
      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.strokeStyle = '#000';
      context.lineWidth = SPONGE * 2;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
      context.restore();
    });
    this.grid.line(from, to, SPONGE, 0);
    const isWet = (point: Point) => distance(point, to) < SPONGE;
    this.termites = this.termites.filter((termite) => !isWet(termite));
    this.drips = this.drips.filter((drip) => !isWet(drip));
    this.embers = this.embers.filter((ember) => !isWet(ember));
    this.impacts = this.impacts.filter((impact) => !isWet(impact));
    const length = distance(from, to);
    if (length > 9 && Math.random() < 0.18) sounds.squeak();
    for (let index = 0; index < Math.min(5, 1 + length / 12); index += 1)
      this.add('foam', { x: to.x + between(-SPONGE, SPONGE), y: to.y + between(-SPONGE, SPONGE) * 0.7 }, { vx: between(-12, 12), vy: between(-26, 30), life: between(0.5, 1.3), size: between(3, 11) });
  }

  // --- Ce qui bouge ----------------------------------------------------------

  private add(kind: Kind, { x, y }: Point, more: Partial<Particle>): void {
    if (this.particles.length > MOST_PARTICLES) return;
    this.particles.push({ kind, x, y, vx: 0, vy: 0, age: 0, life: 1, size: 6, angle: between(0, Math.PI * 2), spin: between(-9, 9), color: '#fff', ...more });
  }

  private draw(step: number): void {
    const { action, particles, termites } = this;
    const { width, height } = this.parts;
    if (particles.length === 0 && termites.length === 0) {
      if (this.isDrawn) action.clearRect(0, 0, width, height);
      this.isDrawn = false;
      return;
    }
    this.isDrawn = true;
    action.clearRect(0, 0, width, height);
    termites.forEach((termite) => this.drawBug(termite, termite.angle, termite.life * termite.speed * 0.5, 1));
    this.particles = particles.filter((particle) => {
      const { kind } = particle;
      particle.age += step;
      const gravity = { shard: 1500, dust: 700, spark: 800, drop: 1100, bug: particle.size ? 1300 : 0, flame: 0, smoke: 0, foam: 0 }[kind];
      particle.vy += gravity * step;
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;
      particle.angle += particle.spin * step;
      const left = 1 - particle.age / particle.life;
      if (left <= 0 || particle.y > height + 40) return false;
      this.drawParticle(particle, left);
      return true;
    });
    action.globalAlpha = 1;
    action.globalCompositeOperation = 'source-over';
  }

  private drawParticle({ kind, x, y, vx, vy, size, angle, color, age }: Particle, left: number): void {
    const { action, glows } = this;
    action.globalCompositeOperation = kind === 'flame' ? 'lighter' : 'source-over';
    if (kind === 'flame' || kind === 'smoke') {
      const grown = kind === 'flame' ? size * (0.5 + left * 0.9) : size * (1.9 - left);
      action.globalAlpha = kind === 'flame' ? Math.min(1, left * 1.6) : left * 0.8;
      action.drawImage(glows[kind], x - grown, y - grown, grown * 2, grown * 2);
      return;
    }
    if (kind === 'bug') {
      this.drawBug({ x, y }, angle, age * 60, Math.min(1, left * 2));
      return;
    }
    action.globalAlpha = Math.min(1, left * 2);
    if (kind === 'spark') {
      action.strokeStyle = left > 0.5 ? '#fff2b0' : '#ff9a2e';
      action.lineWidth = 1.6;
      action.beginPath();
      action.moveTo(x, y);
      action.lineTo(x - vx * 0.03, y - vy * 0.03);
      action.stroke();
    } else if (kind === 'shard') {
      action.save();
      action.translate(x, y);
      action.rotate(angle);
      // Vue par la tranche, puis de face.
      action.scale(1, 0.35 + Math.abs(Math.sin(angle * 1.7)) * 0.65);
      action.beginPath();
      action.moveTo(-size, size * 0.5);
      action.lineTo(size * 0.7, size * 0.8);
      action.lineTo(size * 0.2, -size);
      action.closePath();
      action.fillStyle = 'rgba(214,232,250,.72)';
      action.strokeStyle = 'rgba(255,255,255,.95)';
      action.lineWidth = 0.8;
      action.fill();
      action.stroke();
      action.restore();
    } else if (kind === 'foam') {
      action.beginPath();
      action.arc(x, y, size, 0, Math.PI * 2);
      action.fillStyle = 'rgba(255,255,255,.55)';
      action.strokeStyle = 'rgba(170,205,235,.9)';
      action.lineWidth = 1;
      action.fill();
      action.stroke();
    } else {
      action.fillStyle = color;
      action.beginPath();
      action.arc(x, y, size, 0, Math.PI * 2);
      action.fill();
    }
  }

  private drawBug({ x, y }: Point, angle: number, walk: number, alpha: number): void {
    const { action } = this;
    action.save();
    action.globalAlpha = alpha;
    action.translate(x, y);
    action.rotate(angle);
    action.strokeStyle = '#5a3a14';
    action.lineWidth = 1;
    action.beginPath();
    for (const side of [-1, 1])
      for (let leg = -1; leg <= 1; leg += 1) {
        const swing = Math.sin(walk + leg * 2 + side) * 2;
        action.moveTo(leg * 2.4, side * 1.6);
        action.lineTo(leg * 3.4 + swing, side * 5.4);
      }
    // Les mandibules s'ouvrent et se ferment.
    const bite = 1 + Math.abs(Math.sin(walk * 1.3)) * 1.4;
    action.moveTo(8, 1);
    action.lineTo(11, bite);
    action.moveTo(8, -1);
    action.lineTo(11, -bite);
    action.stroke();
    action.fillStyle = '#e6c48d';
    action.strokeStyle = '#6b431a';
    action.lineWidth = 0.8;
    for (const [at, long, wide] of [[-4.6, 4.8, 3], [1.4, 2.4, 2], [6, 2.7, 2.4]]) {
      action.beginPath();
      action.ellipse(at, 0, long, wide, 0, 0, Math.PI * 2);
      action.fillStyle = at > 5 ? '#c9752a' : '#e6c48d';
      action.fill();
      action.stroke();
    }
    action.restore();
  }
}
