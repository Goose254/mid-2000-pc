/** Pixel : ce qu'elle décide, et comment elle bouge. Rien ici ne touche à l'écran. */
import { Ledge, TASKBAR } from './ledges';

export interface World {
  /** Taille de la zone de travail. */
  width: number;
  height: number;
  /** Haut de chaque fenêtre, même caché, et barre des tâches. */
  grounds: Ledge[];
  /** Parties visibles, où l'on peut sauter. */
  ledges: Ledge[];
  /** Pixels par seconde pour `speed` ; `stillFor` : secondes sans bouger. */
  pointer: { x: number; y: number; speed: number; stillFor: number };
  toy: { x: number; y: number; isMoving: boolean } | null;
  /** Bol de croquettes, posé sur la barre des tâches. */
  bowl: { x: number } | null;
  isNight: boolean;
}

export type Action =
  | 'sit' | 'wash' | 'lie' | 'sleep' | 'purr' | 'meow' | 'play' | 'eat' | 'hold'
  | 'walk' | 'run' | 'crouch' | 'leap' | 'fall' | 'land' | 'hang' | 'hide' | 'peek';

/** Ce que l'écran et les haut-parleurs doivent montrer. */
export type CatEvent = 'meow' | 'heart' | 'snore' | 'thud' | 'bat' | 'eaten';

interface Goal {
  x: number;
  ledge: string;
  isRushed: boolean;
  then: 'sit' | 'eat' | 'bat' | 'sleep' | 'meow';
}

const GRAVITY = 2200;
const WALK = 58;
const RUN = 300;
/** Elle s'approche du bord avant de sauter plus loin que ça. */
const REACH = 300;
/** Demi-largeur : elle ne pose pas les pattes dans le vide. */
const HALF = 20;
/** Vitesse d'une fenêtre qu'on secoue, au-delà de laquelle elle lâche. */
const SHAKEN = 3200;
/** Pixels dont la barre des tâches peut descendre d'un coup sans se dérober sous elle. */
const STEP_DOWN = 8;
/** Hauteur, en pixels, dont le museau dépasse quand elle épie. */
export const PEEK_HEIGHT = 34;
const PEEK_SECONDS = 0.22;
const HIDE_DEPTH = 74;
/** Du milieu de son corps au museau, tête baissée. */
export const MUZZLE = 21;
/** Trop de choses à voir en arrivant pour dormir. */
const CURIOUS_SECONDS = 90;

const CALM: Action[] = ['sit', 'wash', 'lie', 'sleep', 'purr', 'meow', 'play', 'hold'];

export class Cat {
  /** Milieu de ses pattes. */
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  action: Action = 'fall';
  /** Secondes depuis le début de l'action. */
  since = 0;
  /** Vers où elle regarde : -1, 0 ou 1. */
  look: -1 | 0 | 1 = 0;
  /** Calque, d'après ce qui la porte. */
  z = 0;
  events: CatEvent[] = [];
  ledge: string | null = null;

  private duration = 0;
  private ground = { x: 0, y: 0 };
  private goal: Goal | null = null;
  /** Où la mènent ses pattes, sur le bord où elle est. */
  private heading = 0;
  private target: { x: number; ledge: string } | null = null;
  private fallenFrom = 0;
  private pets = 0;
  private beat = 0;
  private stays = false;
  private age = 0;

  constructor(x: number, private readonly random: () => number = Math.random) {
    this.x = x;
    this.y = -30;
  }

  get isAsleep(): boolean {
    return this.action === 'sleep';
  }

  /** Mise au panier : elle y reste jusqu'à ce qu'on la réveille. */
  get isKeptAsleep(): boolean {
    return this.stays;
  }

  /** Pixels cachés derrière le bord, quand elle s'y glisse ou qu'elle épie. */
  get sunk(): number {
    if (this.action === 'hide') return HIDE_DEPTH * Math.min(1, this.since / PEEK_SECONDS);
    if (this.action !== 'peek') return 0;
    const rise = Math.min(1, this.since / PEEK_SECONDS, Math.max(0, (this.duration - this.since) / PEEK_SECONDS));
    return PEEK_HEIGHT * (1 - rise);
  }

  // --- Ce qu'on lui fait -----------------------------------------------------

  /** La souris passe et repasse sur elle. */
  pet(): void {
    if (this.action === 'hang' || !CALM.includes(this.action)) return;
    this.pets += 1;
    if (this.pets < 14) return;
    if (this.action !== 'purr') this.start('purr', 1.8);
    else this.duration = this.since + 1.8;
  }

  /** Un clic : elle répond, ou se réveille. */
  poke(): void {
    this.stays = false;
    if (CALM.includes(this.action) && this.action !== 'purr') this.meow();
  }

  grab(x: number, y: number): void {
    this.forget();
    this.start('hang', Infinity);
    this.drag(x, y);
  }

  drag(x: number, y: number): void {
    if (x !== this.x) this.look = x > this.x ? 1 : -1;
    this.x = x;
    this.y = y;
  }

  release(vx: number, vy: number): void {
    const limit = (value: number, most: number) => Math.max(-most, Math.min(most, value));
    this.vx = limit(vx, 900);
    this.vy = limit(vy, 1200);
    this.fallenFrom = this.y;
    this.start('fall', Infinity);
  }

  /** Va dormir où elle est, ou se réveille. */
  setAsleep(isAsleep: boolean): void {
    this.stays = isAsleep;
    if (isAsleep && this.ledge) this.start('sleep', Infinity);
    else if (this.isAsleep) this.meow();
  }

  /** Accourt vers un point de l'écran, sur ce qui s'en approche le plus. */
  call(x: number, y: number, world: World, then: Goal['then'] = 'meow'): void {
    if (this.action === 'hang' || this.action === 'fall' || this.action === 'leap') return;
    this.stays = false;
    const [best] = world.ledges.map((ledge) => ({ ledge, x: this.within(x, ledge) })).sort((one, other) => Math.hypot(one.x - x, one.ledge.y - y) - Math.hypot(other.x - x, other.ledge.y - y));
    this.goal = { x: best.x, ledge: best.ledge.id, isRushed: true, then };
    this.start('sit', 0.15);
  }

  // --- Le temps passe --------------------------------------------------------

  update(step: number, world: World): void {
    this.since += step;
    this.age += step;
    this.pets = Math.max(0, this.pets - step * 6);
    if (this.action === 'hang') {
      this.z = Infinity;
      return;
    }
    if (this.action === 'leap' || this.action === 'fall') {
      this.z = Infinity;
      this.fly(step, world);
      return;
    }
    const ground = world.grounds.find(({ id }) => id === this.ledge);
    if (!ground || !this.follow(ground, step)) {
      this.drop();
      return;
    }
    this.z = this.action === 'hide' ? ground.z - 2 : ground.z;
    const isNear = Math.hypot(world.pointer.x - this.x, world.pointer.y - (this.y - 30)) < 120;
    if (!['walk', 'run', 'crouch', 'hold'].includes(this.action)) this.look = this.facingTo(world.pointer.x);

    switch (this.action) {
      case 'walk':
      case 'run':
        this.advance(step, ground, world);
        return;
      case 'sit':
        // Un curseur qui s'agite juste au-dessus d'elle, ça s'attrape.
        if (!this.goal && isNear && world.pointer.y < this.y - 18 && world.pointer.speed > 90 && this.pets < 4 && this.since > 0.6) this.start('play', 1.6);
        break;
      case 'play':
        if (isNear && world.pointer.speed > 60) this.duration = this.since + 0.7;
        break;
      case 'purr':
        if (this.tick(0.55)) this.events.push('heart');
        break;
      case 'sleep':
        if (this.tick(1.9)) this.events.push('snore');
        if (world.bowl && !this.stays) this.duration = 0;
        break;
      case 'eat':
        if (!world.bowl) this.duration = 0;
        break;
      default:
    }
    if (this.since < this.duration) return;
    this.next(ground, world);
  }

  /** L'action est finie : la suite logique, sinon une envie. */
  private next(ground: Ledge, world: World): void {
    if (this.action === 'crouch' && this.target) {
      this.jump(world);
      return;
    }
    if (this.action === 'eat' && world.bowl) {
      this.events.push('eaten');
      this.start('wash', 3.5);
      return;
    }
    if (this.action === 'land' && this.y - this.fallenFrom > 260) {
      // Rien ne s'est passé. Personne n'a rien vu.
      this.fallenFrom = this.y;
      this.start('wash', 3);
      return;
    }
    if (this.action === 'hide') {
      this.x = this.within(ground.x + this.random() * ground.width, ground);
      this.start('peek', 2.5 + this.random() * 3);
      return;
    }
    if (this.action === 'peek') {
      // Encore ailleurs, ou d'un bond sur le bord.
      if (this.random() < 0.4) this.start('hide', 0.8 + this.random());
      else {
        this.target = { x: this.x, ledge: ground.id };
        this.jump(world);
      }
      return;
    }
    // Elle s'arrête devant la gamelle, de son côté, le museau au-dessus.
    if (world.bowl) this.goal = { x: world.bowl.x + (world.bowl.x >= this.x ? -MUZZLE : MUZZLE), ledge: TASKBAR, isRushed: true, then: 'eat' };
    else if (world.toy && !this.stays) this.goal = this.towards(world.toy, world);
    if (this.goal) this.pursue(ground, world);
    else this.decide(ground, world);
  }

  private decide(ground: Ledge, world: World): void {
    const isCovered = !world.ledges.some(({ id, x, width }) => id === ground.id && this.x >= x && this.x <= x + width);
    const others = world.ledges.filter(({ id }) => id !== ground.id);
    if (isCovered && others.length > 0) {
      this.goTo(others[Math.floor(this.random() * others.length)], false);
      this.pursue(ground, world);
      return;
    }
    const isCurious = this.age < CURIOUS_SECONDS;
    const isTired = world.isNight || world.pointer.stillFor > 90;
    const wishes: [number, () => void][] = [
      [3, () => this.start('sit', 3 + this.random() * 5)],
      [3.5, () => this.stroll(ground, false)],
      [0.7, () => this.stroll(ground, true)],
      [1.4, () => this.start('wash', 3 + this.random() * 3)],
      [isCurious ? 0.4 : 1.2, () => this.start('lie', isCurious ? 4 : 8 + this.random() * 12)],
      [isCurious ? 0 : isTired ? 5 : 0.5, () => this.start('sleep', 25 + this.random() * 50)],
      [others.length > 0 ? 2.4 : 0, () => this.goTo(others[Math.floor(this.random() * others.length)], this.random() < 0.3)],
      [0.5, () => this.meow()],
      [ground.id === TASKBAR ? 0 : 0.9, () => this.start('hide', 0.9 + this.random() * 1.6)],
    ];
    let draw = this.random() * wishes.reduce((total, [weight]) => total + weight, 0);
    const [, act] = wishes.find(([weight]) => (draw -= weight) < 0) ?? wishes[0];
    act();
    if (this.goal) this.pursue(ground, world);
  }

  private stroll(ground: Ledge, isRushed: boolean): void {
    this.goal = { x: this.within(ground.x + this.random() * ground.width, ground), ledge: ground.id, isRushed, then: 'sit' };
  }

  private goTo(ledge: Ledge, isRushed: boolean): void {
    this.goal = { x: this.within(ledge.x + this.random() * ledge.width, ledge), ledge: ledge.id, isRushed, then: 'sit' };
  }

  /** La pelote, si elle est posée quelque part. */
  private towards(toy: { x: number; y: number }, world: World): Goal | null {
    const under = world.ledges.filter(({ x, y, width }) => toy.x >= x && toy.x <= x + width && y >= toy.y - 4).sort((one, other) => one.y - other.y)[0];
    return under ? { x: this.within(toy.x, under), ledge: under.id, isRushed: true, then: 'bat' } : null;
  }

  /** Un pas vers le but : marcher, sauter, ou faire ce qu'on est venu faire. */
  private pursue(ground: Ledge, world: World): void {
    const { goal } = this;
    if (!goal) return;
    const aim = world.ledges.find(({ id, x, width }) => id === goal.ledge && goal.x >= x - 1 && goal.x <= x + width + 1) ?? world.ledges.find(({ id }) => id === goal.ledge);
    if (!aim) {
      this.goal = null;
      this.start('sit', 1.5);
      return;
    }
    goal.x = this.within(goal.x, aim);
    if (goal.ledge === ground.id) {
      if (Math.abs(goal.x - this.x) < 6) this.arrive(goal, world);
      else this.move(goal.x, goal.isRushed);
      return;
    }
    const edge = this.within(Math.max(aim.x + HALF, Math.min(aim.x + aim.width - HALF, this.x)), ground);
    if (Math.abs(goal.x - this.x) > REACH && Math.abs(edge - this.x) > 12) {
      this.move(edge, goal.isRushed);
      return;
    }
    const landing = Math.abs(goal.x - this.x) > REACH ? this.within(this.x + Math.sign(goal.x - this.x) * REACH, aim) : goal.x;
    this.facing = landing >= this.x ? 1 : -1;
    this.target = { x: landing, ledge: aim.id };
    this.start('crouch', goal.isRushed ? 0.22 : 0.55);
  }

  private arrive(goal: Goal, world: World): void {
    this.goal = null;
    if (goal.then === 'meow') this.meow();
    else if (goal.then === 'eat' && world.bowl) {
      this.x = goal.x;
      this.facing = world.bowl.x >= this.x ? 1 : -1;
      this.start('eat', 5.5);
    }
    else if (goal.then === 'sleep') this.start('sleep', 60);
    else if (goal.then === 'bat' && world.toy) {
      this.facing = world.toy.x >= this.x ? 1 : -1;
      if (Math.abs(world.toy.x - this.x) < 44) this.events.push('bat');
      this.start('play', 0.45);
    } else this.start('sit', 2 + this.random() * 4);
  }

  private move(x: number, isRushed: boolean): void {
    this.target = null;
    this.facing = x >= this.x ? 1 : -1;
    this.heading = x;
    if (this.action !== (isRushed ? 'run' : 'walk')) this.start(isRushed ? 'run' : 'walk', Infinity);
  }

  private advance(step: number, ground: Ledge, world: World): void {
    const isRunning = this.action === 'run';
    // La pelote roule : le but roule avec elle.
    if (this.goal?.then === 'bat' && world.toy) {
      this.goal = this.towards(world.toy, world) ?? this.goal;
      if (this.goal.ledge === ground.id) this.heading = this.goal.x;
    }
    this.facing = this.heading >= this.x ? 1 : -1;
    const left = Math.abs(this.heading - this.x);
    const stride = (isRunning ? RUN : WALK) * step;
    this.x = left <= stride ? this.heading : this.x + this.facing * stride;
    this.x = this.within(this.x, ground);
    if (left > stride && this.since < 12) return;
    if (this.goal) this.pursue(ground, world);
    else this.start('sit', 2 + this.random() * 4);
  }

  // --- En l'air --------------------------------------------------------------

  private jump(world: World): void {
    const { target } = this;
    const aim = world.ledges.find(({ id }) => id === target?.ledge);
    if (!target || !aim) {
      this.start('sit', 1);
      return;
    }
    // Une vraie parabole, qui passe un peu au-dessus du plus haut des deux bords.
    const top = Math.min(this.y, aim.y) - 44;
    const up = Math.sqrt((2 * (this.y - top)) / GRAVITY);
    const down = Math.sqrt((2 * (aim.y - top)) / GRAVITY);
    this.vy = -GRAVITY * up;
    this.vx = (target.x - this.x) / (up + down);
    this.fallenFrom = this.y;
    this.start('leap', up + down);
  }

  private fly(step: number, world: World): void {
    const before = this.y;
    this.x += this.vx * step;
    this.vy = Math.min(1700, this.vy + GRAVITY * step);
    this.y += this.vy * step;
    if (this.x < HALF || this.x > world.width - HALF) {
      this.x = Math.max(HALF, Math.min(world.width - HALF, this.x));
      this.vx *= -0.4;
    }
    if (this.vy < 0) return;
    const isAimed = this.action === 'leap' && this.target;
    const landing = world.ledges
      .filter(({ id, x, y, width }) => this.x >= x - 6 && this.x <= x + width + 6 && y >= before - 2 && y <= this.y + 1 && (!isAimed || id === this.target?.ledge || this.since > this.duration + 0.05))
      .sort((one, other) => one.y - other.y)[0];
    if (landing) this.land(landing);
    else if (this.y > world.height + 200) this.land(world.grounds.find(({ id }) => id === TASKBAR)!);
  }

  private land(ledge: Ledge): void {
    const height = ledge.y - this.fallenFrom;
    this.ledge = ledge.id;
    this.y = ledge.y;
    this.x = this.within(this.x, ledge);
    this.ground = { x: ledge.x, y: ledge.y };
    this.z = ledge.z;
    this.target = null;
    this.vx = 0;
    this.vy = 0;
    if (height > 120) this.events.push('thud');
    this.start('land', height > 260 ? 0.5 : 0.16);
  }

  /** Plus rien sous les pattes. */
  private drop(): void {
    this.forget();
    this.vx = 0;
    this.vy = 0;
    this.fallenFrom = this.y;
    this.start('fall', Infinity);
  }

  /** Suit la fenêtre qui la porte ; faux si elle n'y tient plus. */
  private follow(ground: Ledge, step: number): boolean {
    const dx = ground.x - this.ground.x;
    const dy = ground.y - this.ground.y;
    if (ground.id === TASKBAR && dy > STEP_DOWN) return false;
    this.ground = { x: ground.x, y: ground.y };
    this.x += dx;
    this.y = ground.y;
    const speed = Math.hypot(dx, dy) / Math.max(step, 0.008);
    if (speed > SHAKEN) return false;
    if (speed > 20) {
      this.heading += dx;
      if (CALM.includes(this.action)) this.start('hold', 0.5);
    }
    return this.x >= ground.x - 8 && this.x <= ground.x + ground.width + 8;
  }

  // --- Petites choses --------------------------------------------------------

  private forget(): void {
    this.goal = null;
    this.target = null;
    this.ledge = null;
    this.stays = false;
  }

  private start(action: Action, duration: number): void {
    this.action = action;
    this.since = 0;
    this.beat = 0;
    this.duration = duration;
  }

  private meow(): void {
    this.events.push('meow');
    this.start('meow', 0.8);
  }

  /** Vrai toutes les `period` secondes de l'action en cours. */
  private tick(period: number): boolean {
    if (this.since < this.beat + period) return false;
    this.beat = this.since;
    return true;
  }

  private facingTo(x: number): -1 | 0 | 1 {
    return Math.abs(x - this.x) < 70 ? 0 : x > this.x ? 1 : -1;
  }

  private within(x: number, { x: from, width }: Ledge): number {
    return width < 2 * HALF ? from + width / 2 : Math.max(from + HALF, Math.min(from + width - HALF, x));
  }
}

const cycle = (names: string[], since: number, perSecond: number): string => names[Math.floor(since * perSecond) % names.length];

/** Pose à montrer, par son nom dans la planche. */
export const poseOf = (cat: Cat): string => {
  const { action, since, look, facing } = cat;
  // La planche regarde à droite ; retournée, sa droite est à gauche.
  const side = look * facing;
  switch (action) {
    case 'walk':
      return cycle(['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5'], since, 9);
    case 'run':
      return cycle(['run0', 'run3', 'run2', 'run1'], since, 13);
    case 'crouch':
    case 'hold':
      return cycle(['crouch0', 'crouch1'], since, 8);
    case 'leap':
      return cat.vy < 260 ? 'leap' : 'run0';
    case 'fall':
      return cycle(['fall0', 'fall1'], since, 9);
    case 'land':
    case 'hide':
      return 'land';
    case 'hang':
      return cycle(['hang0', 'hang1'], since, 2.5);
    case 'wash':
      return cycle(['wash0', 'wash1', 'wash0', 'wash1', 'wash0', 'blink'], since, 4);
    case 'purr':
      return cycle(['purr0', 'purr1'], since, 3);
    case 'meow':
      return since < 0.55 ? 'meow' : 'sit1';
    case 'play':
      return cycle(['play1', 'play0'], since, 6);
    case 'eat':
      return cycle(['eat0', 'eat1'], since, 5);
    case 'sleep':
      return cycle(['sleep0', 'sleep1', 'sleep2', 'sleep1'], since, 1.6);
    case 'lie':
      return since % 5 > 4.6 ? 'lie2' : cycle(['lie0', 'lie1'], since, 1.2);
    case 'peek':
      return since % 2.4 > 2.2 ? 'peek3' : side === 0 ? 'peek0' : side < 0 ? 'peek1' : 'peek2';
    default:
      if (since % 3.4 > 3.25) return 'blink';
      return side === 0 ? cycle(['sit0', 'sit1', 'sit2', 'sit3'], since, 2.6) : side < 0 ? 'left' : 'right';
  }
};
