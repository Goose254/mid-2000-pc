import { COLORS, disc, drawFloor, drawOverhead, frustum, LAMP_Z, onFloor, slab, trace } from './art';
import { PLUNGER_TRAVEL, type Ball } from './physics';
import type { Game } from './game';
import { GUST_WIND, MAX_WIND, RESCUES, type RescueGoal } from './rules';
import { scaleAt, screenX, screenY, VIEW_HEIGHT, VIEW_WIDTH } from './projection';
import {
  ARCH, BALL_RADIUS, BUMPERS, DRUM_X, DRUMS_Y, FLIPPER, FLIPPER_PIVOTS, HOLES, LANE_BALL, LIGHTHOUSE, MAELSTROM, SENSORS, SPINNER_Y, TABLE_HEIGHT, TABLE_WIDTH,
} from './table';

type Context = CanvasRenderingContext2D;

/** Pavillons des trois couloirs : bandes de couleur, de gauche à droite. */
const FLAGS = [['#1d4fa3', '#f6f1e2', '#1d4fa3'], ['#f3c331', '#c8352b', '#f3c331'], ['#c8352b', '#f6f1e2', '#1f7f5c']] as const;
const BUOY_COLORS = [[200, 53, 43], [31, 140, 98], [226, 168, 42]] as const;
const BALL_SPRITE = 48;

/** Voyants posés sur la carte. */
interface Lamp {
  x: number;
  y: number;
  color: string;
  isLit: (game: Game) => boolean;
}

const isBlinking = (game: Game): boolean => game.time % 0.5 < 0.3;
const seeks = (game: Game, goal: RescueGoal): boolean => game.rescue >= 0 && RESCUES[game.rescue].goal === goal;

const LAMPS: Lamp[] = [
  { x: 118, y: 470, color: '#4fe0a4', isLit: (game) => (seeks(game, 'jetty') || game.isMultiball) && isBlinking(game) },
  { x: 288, y: 470, color: '#ff7a63', isLit: (game) => (seeks(game, 'stairs') || game.isMultiball) && isBlinking(game) },
  { x: 356, y: 474, color: '#ffd75e', isLit: (game) => game.phase === 'playing' && (game.isStorm || game.isExtraBallLit || (game.rescue < 0 && !game.isMultiball)) && isBlinking(game) },
  { x: 50, y: 460, color: '#ffb347', isLit: (game) => seeks(game, 'drum') && isBlinking(game) },
  { x: 31, y: 362, color: '#8fd3ff', isLit: (game) => seeks(game, 'spin') && isBlinking(game) },
  { x: 203, y: 262, color: '#ffe38a', isLit: (game) => seeks(game, 'bumper') && isBlinking(game) },
  { x: 203, y: 178, color: '#8fd3ff', isLit: (game) => seeks(game, 'flag') && isBlinking(game) },
  { x: 152, y: 412, color: '#ff7a63', isLit: (game) => (game.hornsLit & 1) !== 0 },
  { x: 254, y: 412, color: '#ff7a63', isLit: (game) => (game.hornsLit & 2) !== 0 },
  { x: 22, y: 660, color: '#ff9d3c', isLit: (game) => game.hasLifebuoy },
  { x: 384, y: 660, color: '#ff9d3c', isLit: (game) => game.hasLifebuoy },
  { x: 203, y: 704, color: '#ff9d3c', isLit: (game) => game.saveLeft > 0 && (game.saveLeft > 3 || isBlinking(game)) },
  ...[2, 3, 4, 5].map((factor, index) => ({ x: 149 + index * 36, y: index === 0 || index === 3 ? 634 : 644, color: '#ffe38a', isLit: (game: Game) => game.bonusFactor >= factor })),
];

const layer = (scale: number, draw: (context: Context) => void): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(VIEW_WIDTH * scale);
  canvas.height = Math.round(VIEW_HEIGHT * scale);
  const context = canvas.getContext('2d')!;
  context.scale(scale, scale);
  draw(context);
  return canvas;
};

/** Halo d'un voyant, teinté une fois pour toutes. */
const glow = (color: string): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const light = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  light.addColorStop(0, '#ffffff');
  light.addColorStop(0.18, color);
  light.addColorStop(1, `${color}00`);
  context.fillStyle = light;
  context.fillRect(0, 0, 64, 64);
  return canvas;
};

const ballSprite = (scale: number): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(BALL_SPRITE * scale);
  const context = canvas.getContext('2d')!;
  context.scale(canvas.width / 2, canvas.width / 2);
  context.translate(1, 1);
  const steel = context.createRadialGradient(-0.32, -0.4, 0.04, 0, 0, 1);
  steel.addColorStop(0, '#ffffff');
  steel.addColorStop(0.18, '#e9eef4');
  steel.addColorStop(0.5, '#98a5b4');
  steel.addColorStop(0.8, '#4a5667');
  steel.addColorStop(0.93, '#8794a5');
  steel.addColorStop(1, '#2c3644');
  context.fillStyle = steel;
  context.arc(0, 0, 0.98, 0, 2 * Math.PI);
  context.fill();
  return canvas;
};

/** Affiche une partie sur une toile. Tout ce qui ne bouge pas est préparé à l'avance. */
export class Renderer {
  private readonly context: Context;
  private readonly floor: HTMLCanvasElement;
  private readonly overhead: HTMLCanvasElement;
  private readonly ball: HTMLCanvasElement;
  private readonly glows = new Map<string, HTMLCanvasElement>();
  /** Bouées et billes, triées du fond vers le joueur : numéros de bouée, puis 3 + numéro de bille. */
  private readonly order = [0, 1, 2, 3, 4, 5];
  private readonly rain = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), speed: 0.8 + Math.random() * 0.5 }));

  constructor(canvas: HTMLCanvasElement, private readonly scale: number, private readonly isCalm: boolean) {
    canvas.width = Math.round(VIEW_WIDTH * scale);
    canvas.height = Math.round(VIEW_HEIGHT * scale);
    this.context = canvas.getContext('2d', { alpha: false })!;
    this.floor = layer(scale, drawFloor);
    this.overhead = layer(scale, drawOverhead);
    this.ball = ballSprite(scale);
    for (const { color } of LAMPS) if (!this.glows.has(color)) this.glows.set(color, glow(color));
    this.glows.set('lamp', glow('#fff1b0'));
  }

  draw(game: Game): void {
    const { context, scale } = this;
    const { world } = game;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(this.floor, 0, 0);
    context.setTransform(scale, 0, 0, scale, 0, 0);

    if (world.isMaelstromOpen) this.drawMaelstrom(game.time);
    this.drawFlags(game);
    this.drawInserts(game);
    this.drawDrums(game);
    this.drawSpinner(world.spinnerAngle);
    this.drawPlunger(world.pull);
    this.drawSorted(game);
    this.drawFlippers(game);

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(this.overhead, 0, 0);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    for (const ball of world.balls) if (ball.isActive && ball.rail >= 0) this.drawBall(ball);

    this.drawNight(game);
    this.drawGlows(game);
    if (!this.isCalm && game.phase === 'playing' && game.player.wind >= GUST_WIND) this.drawRain(game);
  }

  private drawMaelstrom(time: number): void {
    const { x, y } = HOLES[MAELSTROM];
    disc(this.context, x, y, 27, 0, '#2f7d92');
    onFloor(this.context, x, y, this.isCalm ? 0 : time * 4, (context) => {
      context.strokeStyle = '#dff6f7';
      context.lineWidth = 2.2;
      for (let arm = 0; arm < 3; arm += 1) {
        context.beginPath();
        for (let step = 0; step <= 16; step += 1) {
          const angle = (arm * 2 * Math.PI) / 3 + step * 0.2;
          context.lineTo((9 + step) * Math.cos(angle), (9 + step) * Math.sin(angle));
        }
        context.stroke();
      }
    });
    disc(this.context, x, y, 11, 0, '#06121c');
  }

  private drawFlags(game: Game): void {
    for (let index = 0; index < FLAGS.length; index += 1) {
      const { x, y } = SENSORS[index];
      const isLit = (game.flagsLit & (1 << index)) !== 0;
      onFloor(this.context, x, y, 0, (context) => {
        context.globalAlpha = isLit ? 1 : 0.32;
        for (let band = 0; band < 3; band += 1) {
          context.fillStyle = FLAGS[index][band];
          context.fillRect(-12 + band * 8, -11, 8, 22);
        }
        context.globalAlpha = 1;
        context.strokeStyle = isLit ? '#fff6cf' : COLORS.ink;
        context.lineWidth = isLit ? 2 : 1;
        context.strokeRect(-12, -11, 24, 22);
      });
    }
  }

  /** Verres éteints des voyants ; leur lumière vient après la nuit. */
  private drawInserts(game: Game): void {
    for (const lamp of LAMPS) {
      disc(this.context, lamp.x, lamp.y, 8, 0, COLORS.ink);
      this.context.globalAlpha = lamp.isLit(game) ? 1 : 0.4;
      disc(this.context, lamp.x, lamp.y, 6.5, 0, lamp.color);
      this.context.globalAlpha = 1;
    }
  }

  private drawDrums(game: Game): void {
    for (let index = 0; index < DRUMS_Y.length; index += 1) {
      const y = (DRUMS_Y[index][0] + DRUMS_Y[index][1]) / 2;
      if (game.world.drumsDown[index]) continue;
      frustum(this.context, DRUM_X - 8, y, 10, 0, 10, 9, [52, 104, 150]);
      frustum(this.context, DRUM_X - 8, y, 10, 9, 10, 12, [230, 224, 205]);
      frustum(this.context, DRUM_X - 8, y, 10, 12, 10, 22, [52, 104, 150], '#7fb0d3');
      disc(this.context, DRUM_X - 5, y - 3, 2.6, 22, '#1b3247');
    }
  }

  /** Anémomètre : quatre godets sur un axe en travers du couloir. */
  private drawSpinner(angle: number): void {
    const { context } = this;
    const y = SPINNER_Y;
    context.strokeStyle = COLORS.brass;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(screenX(7, y, 14), screenY(y, 14));
    context.lineTo(screenX(55, y, 14), screenY(y, 14));
    context.stroke();
    for (let cup = 0; cup < 2; cup += 1) {
      const turn = angle + (cup * Math.PI) / 2;
      const reach = 11 * Math.cos(turn);
      const lift = 14 + 9 * Math.sin(turn);
      context.fillStyle = cup === 0 ? COLORS.red : '#f4f1e6';
      for (const side of [-1, 1]) {
        const py = y + side * reach;
        const pz = side > 0 ? lift : 28 - lift;
        context.beginPath();
        context.arc(screenX(20 + cup * 20, py, pz), screenY(py, pz), 4.2, 0, 2 * Math.PI);
        context.fill();
        context.stroke();
      }
    }
  }

  private drawPlunger(pull: number): void {
    const { context } = this;
    const top = LANE_BALL.y + BALL_RADIUS + pull * PLUNGER_TRAVEL;
    const x = LANE_BALL.x;
    context.strokeStyle = '#dfe5ea';
    context.lineWidth = 2;
    context.beginPath();
    const coils = 7;
    for (let coil = 0; coil <= coils; coil += 1) {
      const y = top + 6 + ((TABLE_HEIGHT - 4 - top - 6) * coil) / coils;
      context.lineTo(screenX(x + (coil % 2 ? 8 : -8), y, 5), screenY(y, 5));
    }
    context.stroke();
    frustum(context, x, top + 4, 11, 0, 11, 9, [217, 164, 65], COLORS.brassLight);
  }

  private depthOf(game: Game, item: number): number {
    if (item < 3) return BUMPERS[item].y;
    const ball = game.world.balls[item - 3];
    return ball.isActive && ball.rail < 0 ? ball.y : -1;
  }

  private drawSorted(game: Game): void {
    const { order } = this;
    for (let i = 1; i < order.length; i += 1) {
      const item = order[i];
      const y = this.depthOf(game, item);
      let j = i - 1;
      for (; j >= 0 && this.depthOf(game, order[j]) > y; j -= 1) order[j + 1] = order[j];
      order[j + 1] = item;
    }
    for (const item of order) {
      if (item < 3) this.drawBuoy(game, item);
      else if (this.depthOf(game, item) >= 0) this.drawBall(game.world.balls[item - 3]);
    }
  }

  /** Bouée à cloche : flotteur, cage et feu. Touchée, elle s'enfonce et s'allume. */
  private drawBuoy(game: Game, index: number): void {
    const { context } = this;
    const { x, y, radius } = BUMPERS[index];
    const since = game.time - game.bumperHit[index];
    const isHit = game.bumperHit[index] >= 0 && since < 0.16;
    const sink = isHit ? 4 : 0;
    const color = BUOY_COLORS[index];
    disc(context, x + 4, y + 5, radius + 3, 0, 'rgba(16,28,48,0.28)');
    frustum(context, x, y, radius, 0, radius, 11 - sink, [240, 234, 218]);
    frustum(context, x, y, radius, 11 - sink, radius - 4, 20 - sink, color, isHit ? '#fff6cf' : '#f4eeda');
    frustum(context, x, y, 11, 20 - sink, 5, 38 - sink, color);
    disc(context, x, y, 5.5, 40 - sink, isHit ? '#ffffff' : '#ffe38a');
  }

  private drawBall(ball: Ball): void {
    const { context } = this;
    if (ball.hole >= 0) return;
    if (ball.rail < 0) disc(context, ball.x + 4, ball.y + 5, BALL_RADIUS, 0, 'rgba(10,18,32,0.35)');
    const z = ball.z + BALL_RADIUS;
    const radius = BALL_RADIUS * scaleAt(ball.y, z);
    context.drawImage(this.ball, screenX(ball.x, ball.y, z) - radius, screenY(ball.y, z) - radius, 2 * radius, 2 * radius);
  }

  private drawFlippers(game: Game): void {
    const { length, thick, thin } = FLIPPER;
    for (const { side, angle } of game.world.flippers) {
      const [px, py] = FLIPPER_PIVOTS[side];
      const turn = side === 0 ? angle : Math.PI - angle;
      const shape: [number, number][] = [];
      for (let step = 0; step <= 16; step += 1) {
        const isTip = step > 8;
        const around = turn + Math.PI / 2 + ((step - (isTip ? 1 : 0)) * Math.PI) / 15 + (isTip ? Math.PI * (7 / 15) : 0);
        const radius = isTip ? thin : thick;
        const from = isTip ? length : 0;
        shape.push([px + from * Math.cos(turn) + radius * Math.cos(around), py + from * Math.sin(turn) + radius * Math.sin(around)]);
      }
      slab(this.context, shape, 13, '#f6efe0', '#8f2a20');
      trace(this.context, shape, 13);
      this.context.strokeStyle = COLORS.red;
      this.context.lineWidth = 1.6;
      this.context.stroke();
      disc(this.context, px, py, 4, 13, COLORS.brass);
    }
  }

  /** La nuit tombe avec le vent ; le faisceau du phare rend ses couleurs à la carte. */
  private drawNight(game: Game): void {
    const { context } = this;
    const isPlaying = game.phase === 'playing' || game.phase === 'bonus';
    const dark = isPlaying ? 0.2 + (0.3 * game.player.wind) / MAX_WIND : 0.42;
    const angle = this.isCalm ? 2.3 : game.time * 0.7;
    trace(context, ARCH_OUTLINE);
    context.save();
    context.clip();
    context.beginPath();
    context.rect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    // Le faisceau est retiré du voile : tracé dans l'autre sens, il y fait un trou.
    const lampX = screenX(LIGHTHOUSE.x, LIGHTHOUSE.y, LAMP_Z);
    const lampY = screenY(LIGHTHOUSE.y, LAMP_Z);
    const spread = 0.17;
    context.moveTo(lampX, lampY);
    context.lineTo(lampX + 1000 * Math.cos(angle + spread), lampY + 1000 * Math.sin(angle + spread));
    context.lineTo(lampX + 1000 * Math.cos(angle - spread), lampY + 1000 * Math.sin(angle - spread));
    context.closePath();
    context.fillStyle = game.isTilted ? 'rgba(60,8,8,0.6)' : `rgba(14,26,54,${dark.toFixed(2)})`;
    context.fill('evenodd');
    context.restore();
  }

  private drawGlows(game: Game): void {
    const { context } = this;
    context.globalCompositeOperation = 'lighter';
    for (const lamp of LAMPS) if (lamp.isLit(game)) this.drawGlow(this.glows.get(lamp.color)!, screenX(lamp.x, lamp.y), screenY(lamp.y), 17);
    for (let index = 0; index < BUMPERS.length; index += 1) {
      const { x, y } = BUMPERS[index];
      if (game.bumperHit[index] >= 0 && game.time - game.bumperHit[index] < 0.16) this.drawGlow(this.glows.get('lamp')!, screenX(x, y, 30), screenY(y, 30), 44);
    }
    this.drawGlow(this.glows.get('lamp')!, screenX(LIGHTHOUSE.x, LIGHTHOUSE.y, LAMP_Z), screenY(LIGHTHOUSE.y, LAMP_Z), 26);
    context.globalCompositeOperation = 'source-over';
  }

  private drawGlow(image: HTMLCanvasElement, x: number, y: number, radius: number): void {
    this.context.drawImage(image, x - radius, y - radius, 2 * radius, 2 * radius);
  }

  /** Pluie couchée par le vent. */
  private drawRain(game: Game): void {
    const { context } = this;
    const strength = (game.player.wind - GUST_WIND + 1) / (MAX_WIND - GUST_WIND + 1);
    const lean = game.world.wind * 0.12;
    const count = Math.round(this.rain.length * strength);
    context.beginPath();
    for (let index = 0; index < count; index += 1) {
      const drop = this.rain[index];
      const y = ((drop.y + game.time * drop.speed) % 1) * (VIEW_HEIGHT + 20) - 10;
      const x = drop.x * (VIEW_WIDTH + 40) - 20 + lean * (y / VIEW_HEIGHT) * 4;
      context.moveTo(x, y);
      context.lineTo(x + lean, y + 13);
    }
    context.strokeStyle = 'rgba(214,232,245,0.45)';
    context.lineWidth = 1;
    context.stroke();
  }
}

const ARCH_OUTLINE: [number, number][] = [...ARCH.map(([x, y]): [number, number] => [x, y]), [6, TABLE_HEIGHT], [TABLE_WIDTH - 6, TABLE_HEIGHT]];
