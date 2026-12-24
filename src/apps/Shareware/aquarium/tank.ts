/** La vie du bac : qui nage où, et pourquoi. Aucun dessin ici, tout est en unités d'un bac de 480 de haut. */
import { population, Species } from './species';

export const TANK_HEIGHT = 480;
/** Là où commence le sable. */
export const SAND = 412;
/** Dessus du Minitel, où dort le poisson-chat, et hauteur de son museau quand il y est. */
export const MINITEL = { x: 0.19, top: 276, width: 150 };
export const CHEST = { x: 0.7, top: 326 };
/** Un poisson voit une paillette à cette distance. */
const SIGHT = 260;
const KNOCK_SECONDS = 1.7;
const PUFFED_SECONDS = 4;

export interface Point {
  x: number;
  y: number;
}

export interface Fish extends Point {
  species: Species;
  vx: number;
  vy: number;
  depth: number;
  length: number;
  /** De 1 (vers la droite) à −1 : il pivote en passant par zéro. */
  facing: number;
  /** Battement de la queue. */
  beat: number;
  /** De 0 à 1 : au-delà, il laisse les paillettes. */
  belly: number;
  /** Secondes de peur qui lui restent, et de quoi. */
  fright: number;
  danger: Point;
  goal: Point;
  /** Secondes avant de changer d'idée. */
  patience: number;
  /** Le poisson-ballon : secondes à rester gonflé, et où il en est, de 0 à 1. */
  puffedFor: number;
  puff: number;
  /** Secondes de sieste ; seul le poisson-chat dort. */
  nap: number;
  /** Lassé de la souris, en secondes. */
  bored: number;
}

export interface Flake extends Point {
  /** Hauteur où elle se posera sur le sable. */
  floor: number;
  sway: number;
  age: number;
  color: string;
}

export interface Bubble extends Point {
  size: number;
  sway: number;
}

const FLAKES = ['#d8452e', '#e8a33a', '#7fae3f', '#c9702c'];
const between = (low: number, high: number): number => low + Math.random() * (high - low);
const near = (one: Point, other: Point): number => Math.hypot(one.x - other.x, one.y - other.y);

export class Tank {
  fish: Fish[] = [];
  flakes: Flake[] = [];
  bubbles: Bubble[] = [];
  /** Souris dans le bac, et depuis combien de temps elle ne bouge plus. */
  pointer: (Point & { still: number }) | null = null;
  /** Le coffre est ouvert tant que c'est positif. */
  chest = 0;
  eaten = 0;
  time = 0;
  /** Appelé quand un poisson attrape une paillette. */
  onEat: () => void = () => undefined;
  private school: Point & { patience: number } = { x: 300, y: 200, patience: 0 };
  private chestIn = 6;
  private airIn = 0;

  constructor(public width: number, visits: number) {
    this.populate(visits);
  }

  /** Ajoute ou retire des poissons pour suivre les visites ; ceux qui sont là restent où ils sont. */
  populate(visits: number): void {
    this.fish = population(visits).flatMap(({ species, count }) => {
      const here = this.fish.filter((fish) => fish.species.id === species.id).slice(0, count);
      return [...here, ...Array.from({ length: count - here.length }, () => this.born(species))];
    });
  }

  /** La fenêtre change de largeur : tout le monde reste dedans. */
  resize(width: number): void {
    const ratio = width / this.width;
    this.width = width;
    for (const being of [...this.fish, ...this.flakes, ...this.bubbles]) being.x *= ratio;
  }

  /** Une pincée de paillettes, à la surface. */
  feed(x: number): void {
    for (let index = 0; index < 5; index += 1) {
      this.flakes.push({ x: Math.min(this.width - 8, Math.max(8, x + between(-22, 22))), y: between(-14, 2), floor: SAND + between(8, 56), sway: Math.random() * 6, age: 0, color: FLAKES[Math.floor(Math.random() * FLAKES.length)] });
    }
    if (this.flakes.length > 60) this.flakes.splice(0, this.flakes.length - 60);
  }

  /** Toc toc sur la vitre. */
  knock(at: Point): void {
    for (const fish of this.fish) {
      if (fish.species.habit === 'passer') continue;
      fish.fright = KNOCK_SECONDS + Math.random() * 0.6;
      fish.danger = at;
      fish.nap = 0;
      if (fish.species.id === 'puffer') fish.puffedFor = PUFFED_SECONDS;
    }
  }

  update(step: number): void {
    this.time += step;
    if (this.pointer) this.pointer.still += step;
    this.sink(step);
    this.blow(step);
    this.lead(step);
    for (const fish of this.fish) this.swim(fish, step);
  }

  private born(species: Species): Fish {
    const facing = Math.random() < 0.5 ? 1 : -1;
    const length = between(...species.length);
    const isPasser = species.habit === 'passer';
    return {
      species,
      x: isPasser ? -facing * length : between(40, this.width - 40),
      y: this.height(species),
      vx: facing * species.speed * 0.5,
      vy: 0,
      depth: between(...species.depth),
      length,
      facing,
      beat: Math.random() * 6,
      belly: 0,
      fright: 0,
      danger: { x: 0, y: 0 },
      goal: { x: between(40, this.width - 40), y: this.height(species) },
      patience: isPasser ? between(8, 30) : 0,
      puffedFor: 0,
      puff: 0,
      nap: 0,
      bored: 0,
    };
  }

  private height({ zone: [high, low] }: Species): number {
    return 30 + between(high, low) * (SAND - 40);
  }

  private sink(step: number): void {
    for (const flake of this.flakes) {
      flake.age += step;
      // Elle flotte un instant avant de couler.
      if (flake.age < 0.7 || flake.y >= flake.floor) continue;
      flake.y = Math.min(flake.floor, flake.y + 26 * step);
      flake.x += Math.sin(this.time * 2 + flake.sway) * 9 * step;
    }
    this.flakes = this.flakes.filter(({ age }) => age < 45);
  }

  private blow(step: number): void {
    this.chest = Math.max(0, this.chest - step);
    this.chestIn -= step;
    if (this.chestIn <= 0) {
      this.chestIn = between(14, 26);
      this.chest = 3.2;
    }
    if (this.chest > 0.6 && Math.random() < step * 16) this.bubbles.push(this.bubbleAt(this.width * CHEST.x + between(-26, 26), CHEST.top + 26, 2, 7));
    this.airIn -= step;
    if (this.airIn <= 0) {
      this.airIn = between(0.08, 0.3);
      this.bubbles.push(this.bubbleAt(this.width * 0.93 + between(-3, 3), SAND + 10, 1.2, 4));
    }
    for (const bubble of this.bubbles) {
      bubble.y -= (46 + bubble.size * 7) * step;
      bubble.x += Math.sin(this.time * 4 + bubble.sway) * 12 * step;
    }
    this.bubbles = this.bubbles.filter(({ y }) => y > 4);
  }

  private bubbleAt(x: number, y: number, low: number, high: number): Bubble {
    return { x, y, size: between(low, high), sway: Math.random() * 6 };
  }

  /** Le banc de néons suit un point que personne ne voit. */
  private lead(step: number): void {
    this.school.patience -= step;
    if (this.school.patience > 0) return;
    this.school = { x: between(70, this.width - 70), y: between(110, 300), patience: between(4, 9) };
  }

  /** Où un poisson veut aller, et à quel pas. */
  private wish(fish: Fish, step: number): Point & { pace: number } {
    const { species } = fish;
    if (fish.fright > 0) {
      const away = Math.max(1, near(fish, fish.danger));
      return { x: fish.x + ((fish.x - fish.danger.x) / away) * 200 + fish.facing * 60, y: fish.y + ((fish.y - fish.danger.y) / away) * 90, pace: 4.2 };
    }
    if (species.habit === 'passer') return this.pass(fish, step);
    if (fish.nap > 0) {
      fish.nap -= step;
      return { x: this.width * MINITEL.x + 14, y: MINITEL.top - 15, pace: near(fish, { x: this.width * MINITEL.x + 14, y: MINITEL.top - 15 }) > 30 ? 1 : 0.35 };
    }
    if (fish.belly < 1 && species.habit !== 'drift') {
      let best: Flake | null = null;
      for (const flake of this.flakes) if (near(fish, flake) < Math.min(SIGHT, best ? near(fish, best) : SIGHT)) best = flake;
      if (best) return { x: best.x - fish.facing * fish.length * 0.42, y: best.y, pace: 2.6 };
    }
    fish.bored = Math.max(0, fish.bored - step);
    const { pointer } = this;
    if (species.isCurious && pointer && fish.bored === 0 && pointer.y < SAND + 40) {
      const isCat = species.id === 'catfish';
      if (near(fish, pointer) < (isCat ? 420 : 220) && pointer.still < 7) {
        // Il s'arrête le museau devant, et finit par se lasser.
        fish.patience -= step;
        if (fish.patience < -9) {
          fish.bored = between(8, 16);
          fish.patience = 0;
        }
        const side = fish.x < pointer.x ? -1 : 1;
        return { x: pointer.x + side * (fish.length * 0.5 + 14), y: pointer.y, pace: isCat ? 2.4 : 1.3 };
      }
    }
    if (species.habit === 'school') {
      const spread = (fish.length * 97.3) % 1;
      return { x: this.school.x + Math.cos(spread * 40) * 46 * (0.4 + spread), y: this.school.y + Math.sin(spread * 40) * 34 * (0.4 + spread), pace: 1 };
    }
    fish.patience -= step;
    if (fish.patience <= 0 || near(fish, fish.goal) < 24) {
      fish.goal = { x: between(fish.length / 2 + 6, this.width - fish.length / 2 - 6), y: this.height(species) };
      fish.patience = between(5, 14);
      if (species.id === 'catfish' && Math.random() < 0.3) fish.nap = between(12, 22);
    }
    return { ...fish.goal, pace: 0.45 + 0.55 * Math.abs(Math.sin(this.time * 0.21 + fish.length)) };
  }

  /** Requin, baleine : un aller, une longue absence, un retour. */
  private pass(fish: Fish, step: number): Point & { pace: number } {
    const margin = fish.length * 0.75;
    const isOut = fish.x < -margin || fish.x > this.width + margin;
    if (isOut) {
      fish.patience -= step;
      if (fish.patience > 0) return { x: fish.x, y: fish.y, pace: 0 };
      fish.patience = between(35, 80);
      fish.facing = fish.x < 0 ? 1 : -1;
      fish.y = this.height(fish.species);
      fish.x = fish.facing > 0 ? 1 - margin : this.width + margin - 1;
    }
    return { x: fish.x + fish.facing * 400, y: fish.y + Math.sin(this.time * 0.5) * 8, pace: 1 };
  }

  private swim(fish: Fish, step: number): void {
    const { species } = fish;
    const wish = this.wish(fish, step);
    fish.fright = Math.max(0, fish.fright - step);
    fish.belly = Math.max(0, fish.belly - step / 70);
    fish.puffedFor = Math.max(0, fish.puffedFor - step);
    const isPuffing = fish.puffedFor > 0;
    fish.puff += (Number(isPuffing) - fish.puff) * (1 - Math.exp(-step * (isPuffing ? 9 : 1.4)));

    const away = Math.hypot(wish.x - fish.x, wish.y - fish.y);
    const speed = species.speed * wish.pace * (fish.puff > 0.5 ? 0.25 : 1);
    const ease = Math.min(1, away / 40);
    const [wx, wy] = away < 1 ? [0, 0] : [((wish.x - fish.x) / away) * speed * ease, ((wish.y - fish.y) / away) * speed * ease * 0.8];
    const agility = 1 - Math.exp(-step * (fish.fright > 0 ? 7 : species.habit === 'school' ? 2.6 : 1.8));
    fish.vx += (wx - fish.vx) * agility;
    fish.vy += (wy - fish.vy) * agility;
    if (species.habit === 'school') this.keepApart(fish, step);
    fish.x += fish.vx * step;
    fish.y += fish.vy * step + (species.habit === 'drift' ? Math.sin(this.time * 1.3 + fish.length) * 6 * step : 0);

    if (species.habit !== 'passer') {
      const margin = Math.min(fish.length * 0.5, this.width / 3);
      fish.x = Math.min(this.width - margin, Math.max(margin, fish.x));
      fish.y = Math.min(SAND + (species.habit === 'sand' ? 24 : 6), Math.max(16, fish.y));
      if (Math.abs(fish.vx) > 3) fish.facing += Math.sign(Math.sign(fish.vx) - fish.facing) * Math.min(Math.abs(Math.sign(fish.vx) - fish.facing), step * 4.5);
    }
    fish.beat += step * (2.4 + Math.hypot(fish.vx, fish.vy) * 0.11);
    if (species.habit !== 'passer') this.eat(fish);
  }

  /** Dans le banc, chacun garde ses distances. */
  private keepApart(fish: Fish, step: number): void {
    for (const other of this.fish) {
      if (other === fish || other.species !== fish.species) continue;
      const away = near(fish, other);
      if (away > 22 || away === 0) continue;
      const push = ((22 - away) / 22) * 90 * step;
      fish.vx += ((fish.x - other.x) / away) * push;
      fish.vy += ((fish.y - other.y) / away) * push;
    }
  }

  private eat(fish: Fish): void {
    if (fish.belly >= 1 || fish.fright > 0) return;
    const mouth = { x: fish.x + fish.facing * fish.length * 0.42, y: fish.y };
    const caught = this.flakes.findIndex((flake) => near(mouth, flake) < 6 + fish.length * 0.1);
    if (caught < 0) return;
    this.flakes.splice(caught, 1);
    fish.belly = Math.min(1.2, fish.belly + 14 / fish.length);
    this.eaten += 1;
    this.onEat();
  }
}
