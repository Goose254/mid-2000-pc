import { tried } from '@/common/tips/triedStore';
import { STEP, World, type Ball } from './physics';
import {
  GUST_WIND, MAX_BONUS_FACTOR, MAX_WIND, RESCUES, newPlayer, nextPlayer, nextRescue, rescuedCount, windFactor, type Player, type RescueGoal,
} from './rules';
import { BUMPERS, CAVE, LANE_X, MAELSTROM, type EventKind, type Side } from './table';

export type Phase = 'idle' | 'playing' | 'bonus' | 'over';

export interface Message {
  /** Clé des catalogues, sous `message`. */
  key: string;
  values?: Record<string, string | number>;
}

export type SoundName =
  | 'bell' | 'sling' | 'drum' | 'horn' | 'flag' | 'click' | 'spin' | 'ramp' | 'cave' | 'maelstrom' | 'launch' | 'flipper' | 'drain' | 'wall'
  | 'rescue' | 'extra' | 'tilt' | 'jackpot' | 'bonus' | 'over';

/** Points de base de chaque élément. */
export const POINTS = {
  bumper: 500, sling: 100, drum: 2000, drums: 10_000, horn: 1500, horns: 5000, flag: 1000, flags: 10_000, inlane: 500, outlane: 3000, spin: 200,
  ramp: 5000, cave: 2500, lock: 15_000, rescue: 50_000, jackpot: 40_000, stormJackpot: 100_000, bonusUnit: 500,
} as const;

const SAVE_SECONDS = 10;
const MULTIBALL_SAVE_SECONDS = 14;
const STORM_SECONDS = 60;
const COMBO_SECONDS = 6;
const HOLE_SECONDS = 1.4;
const BONUS_SECONDS = 2.6;
const MESSAGE_SECONDS = 4;
/** Une secousse compte pour 1 et s'oublie en deux secondes. */
const TILT_LIMIT = 2.6;
const TILT_RECOVERY = 0.5;
const CALM_SECONDS = 45;

/** Une partie de « Gros Temps », sans affichage ni son : le temps n'avance que par `advance`. */
export class Game {
  readonly world: World;
  phase: Phase = 'idle';
  players: Player[] = [newPlayer()];
  current = 0;
  message: Message = { key: 'ready', values: { ball: 1 } };
  /** Change dès que le panneau est à redessiner. */
  version = 0;
  time = 0;

  /** Sauvetage en cours, ou -1. */
  rescue = -1;
  rescueLeft = 0;
  rescueCount = 0;
  isStorm = false;
  stormLeft = 0;
  flagsLit = 0;
  hornsLit = 0;
  bonusFactor = 1;
  bonusUnits = 0;
  /** Bouées de sauvetage allumées : le prochain couloir extérieur rend la bille. */
  hasLifebuoy = false;
  isExtraBallLit = false;
  saveLeft = 0;
  isTilted = false;
  /** Instant du dernier choc de chaque bouée, pour l'éclairer. */
  readonly bumperHit = BUMPERS.map(() => -1);
  readonly slingHit = [-1, -1];

  private tilt = 0;
  private isFresh = true;
  private lastRescue = -1;
  private lastRamp = -1;
  private combo = 0;
  private comboLeft = 0;
  private bumperCount = 0;
  private spinCount = 0;
  private calm = 0;
  private bonusLeft = 0;
  private messageLeft = 0;
  private readonly holeLeft = [0, 0];
  private pendingServes = 0;
  private pendingLeft = 0;
  private rest = 0;

  constructor(
    private readonly playSound: (sound: SoundName, strength?: number) => void = () => undefined,
    random: () => number = Math.random
  ) {
    this.world = new World((kind, index, ball) => this.handle(kind, index, ball), random);
  }

  get player(): Player {
    return this.players[this.current];
  }

  get isMultiball(): boolean {
    return this.world.activeBalls + this.pendingServes > 1;
  }

  /** Une bille attend sur le ressort. */
  get isBallWaiting(): boolean {
    for (const ball of this.world.balls) if (ball.isActive && ball.x > LANE_X && ball.y > 700) return true;
    return false;
  }

  start(playerCount: number): void {
    this.players = Array.from({ length: playerCount }, newPlayer);
    if (playerCount > 1) tried('flipper-a-plusieurs');
    this.current = 0;
    this.lastRescue = -1;
    this.beginBall();
  }

  private beginBall(): void {
    const { player, world } = this;
    if (player.extraBalls > 0 && player.ball > 0) player.extraBalls -= 1;
    else player.ball += 1;
    this.phase = 'playing';
    this.rescue = -1;
    this.isStorm = false;
    this.flagsLit = 0;
    this.hornsLit = 0;
    this.bonusFactor = 1;
    this.bonusUnits = 0;
    this.hasLifebuoy = false;
    this.isExtraBallLit = false;
    this.isTilted = false;
    this.isFresh = true;
    this.tilt = 0;
    this.calm = 0;
    this.comboLeft = 0;
    this.saveLeft = 0;
    this.pendingServes = 0;
    this.holeLeft.fill(0);
    world.clear();
    world.drumsDown.fill(false);
    world.isMaelstromOpen = player.locked > 0;
    world.serve();
    this.say(this.players.length > 1 ? 'playerReady' : 'ready', { player: this.current + 1, ball: player.ball });
  }

  // Commandes ---------------------------------------------------------------

  setFlipper(side: Side, isUp: boolean): void {
    const flipper = this.world.flippers[side];
    const isAllowed = isUp && this.phase === 'playing' && !this.isTilted;
    if (isAllowed === flipper.isUp) return;
    flipper.isUp = isAllowed;
    this.playSound('flipper', isAllowed ? 1 : 0.4);
    // Un coup de batteur fait tourner les pavillons allumés.
    if (isAllowed) this.flagsLit = side === 0 ? ((this.flagsLit >> 1) | (this.flagsLit << 2)) & 7 : ((this.flagsLit << 1) | (this.flagsLit >> 2)) & 7;
  }

  setPlunger(isPulling: boolean): void {
    if (isPulling && (this.phase !== 'playing' || this.isTilted)) return;
    if (this.world.isPulling && !isPulling && this.isBallWaiting) this.playSound('launch', this.world.pull);
    this.world.isPulling = isPulling;
  }

  /** Secoue la table ; à trop insister, elle « tilte ». */
  nudge(dx: number, dy: number): void {
    if (this.phase !== 'playing' || this.isTilted) return;
    this.world.nudge(dx * 130, dy * 130);
    this.playSound('wall', 5);
    this.tilt += 1;
    if (this.tilt <= TILT_LIMIT) {
      if (this.tilt > TILT_LIMIT - 1) this.say('tiltWarning');
      return;
    }
    this.isTilted = true;
    tried('flipper-tilt');
    this.rescue = -1;
    this.pendingServes = 0;
    this.releaseControls();
    this.say('tilt');
    this.playSound('tilt');
  }

  /** Fenêtre quittée ou table bloquée : rien ne reste enfoncé. */
  releaseControls(): void {
    this.world.flippers[0].isUp = false;
    this.world.flippers[1].isUp = false;
    this.world.isPulling = false;
    this.world.pull = 0;
  }

  // Temps -------------------------------------------------------------------

  /** Avance de `seconds`, par pas fixes ; le reliquat attend l'image suivante. */
  advance(seconds: number): void {
    this.rest += seconds;
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.time += STEP;
      const { wind } = this.player;
      const gust = this.phase === 'playing' && wind >= GUST_WIND ? (wind - GUST_WIND + 1) * 9 : 0;
      this.world.wind = gust * Math.sin(this.time * 0.9) * (0.6 + 0.4 * Math.sin(this.time * 2.3));
      this.world.step();
    }
    this.tick(seconds);
  }

  private tick(seconds: number): void {
    if (this.messageLeft > 0) {
      this.messageLeft -= seconds;
      if (this.messageLeft <= 0) this.showGoal();
    }
    if (this.phase === 'bonus') {
      this.bonusLeft -= seconds;
      if (this.bonusLeft <= 0) this.nextTurn();
      return;
    }
    if (this.phase !== 'playing') return;

    this.tilt = Math.max(0, this.tilt - TILT_RECOVERY * seconds);
    this.saveLeft = Math.max(0, this.saveLeft - seconds);
    this.comboLeft = Math.max(0, this.comboLeft - seconds);
    for (let hole = 0; hole < this.holeLeft.length; hole += 1) {
      if (this.holeLeft[hole] <= 0) continue;
      this.holeLeft[hole] -= seconds;
      if (this.holeLeft[hole] <= 0) this.world.eject(hole);
    }
    if (this.pendingServes > 0) {
      this.pendingLeft -= seconds;
      if (this.pendingLeft <= 0) {
        this.pendingServes -= 1;
        this.pendingLeft = 0.9;
        this.world.serve(true);
      }
    }
    if (this.isFresh) return;

    // Sans rien toucher qui l'excite, le vent retombe peu à peu.
    this.calm += seconds;
    if (this.calm > CALM_SECONDS && this.player.wind > 1 && !this.isStorm) this.setWind(this.player.wind - 1);
    if (this.isStorm) {
      const before = Math.ceil(this.stormLeft);
      this.stormLeft -= seconds;
      if (Math.ceil(this.stormLeft) !== before) this.version += 1;
      if (this.stormLeft <= 0) this.endStorm();
    } else if (this.rescue >= 0) {
      const before = Math.ceil(this.rescueLeft);
      this.rescueLeft -= seconds;
      if (Math.ceil(this.rescueLeft) !== before) this.version += 1;
      if (this.rescueLeft <= 0) {
        this.say('rescueLost', { ship: RESCUES[this.rescue].id });
        this.rescue = -1;
      }
    }
  }

  // Événements de la table ----------------------------------------------------

  handle(kind: EventKind, index: number, ball: Ball): void {
    if (kind === 'wall') {
      this.playSound('wall', index);
      return;
    }
    if (kind === 'drain') {
      this.drain();
      return;
    }
    if (this.phase !== 'playing') return;
    // Table bloquée : la bille ne fait plus que descendre.
    if (this.isTilted) {
      if (kind === 'cave') this.holeLeft[CAVE] = 0.3;
      if (kind === 'maelstrom') this.holeLeft[MAELSTROM] = 0.3;
      return;
    }
    switch (kind) {
      case 'enter':
        if (this.isFresh) {
          this.isFresh = false;
          this.saveLeft = SAVE_SECONDS;
        }
        break;
      case 'bumper':
        this.bumperHit[index] = this.time;
        this.score(POINTS.bumper * windFactor(this.player.wind));
        this.playSound('bell', index);
        this.bumperCount += 1;
        if (this.bumperCount % 25 === 0) this.setWind(this.player.wind + 1);
        this.progress('bumper');
        break;
      case 'sling':
        this.slingHit[index] = this.time;
        this.score(POINTS.sling);
        this.playSound('sling');
        break;
      case 'drum':
        this.hitDrum();
        break;
      case 'horn':
        this.hitHorn(index);
        break;
      case 'flag':
        this.crossFlag(index);
        break;
      case 'inlane':
        this.score(POINTS.inlane);
        this.bonusUnits += 1;
        this.playSound('click');
        break;
      case 'outlane':
        this.score(POINTS.outlane);
        this.playSound('click');
        if (this.hasLifebuoy) {
          this.hasLifebuoy = false;
          this.saveLeft = Math.max(this.saveLeft, 4);
          this.say('lifebuoyUsed');
        }
        break;
      case 'spin':
        this.score(POINTS.spin * windFactor(this.player.wind));
        this.playSound('spin');
        this.spinCount += 1;
        if (this.spinCount % 20 === 0) this.setWind(this.player.wind + 1);
        this.progress('spin');
        break;
      case 'ramp':
        this.finishRamp(index);
        break;
      case 'cave':
        this.enterCave();
        break;
      case 'maelstrom':
        this.enterMaelstrom(ball);
        break;
    }
  }

  private hitDrum(): void {
    const { world } = this;
    this.score(POINTS.drum);
    this.bonusUnits += 1;
    this.playSound('drum');
    this.progress('drum');
    if (!world.drumsDown.every(Boolean)) return;
    world.drumsDown.fill(false);
    this.score(POINTS.drums);
    this.setWind(this.player.wind + 1);
    if (world.isMaelstromOpen || this.isMultiball) return;
    world.isMaelstromOpen = true;
    this.say('maelstromOpen');
  }

  private hitHorn(index: number): void {
    this.score(POINTS.horn);
    this.playSound('horn', index);
    this.hornsLit |= 1 << index;
    if (this.hornsLit !== 3) return;
    this.hornsLit = 0;
    this.score(POINTS.horns);
    this.hasLifebuoy = true;
    this.say('lifebuoyLit');
  }

  private crossFlag(index: number): void {
    this.score(POINTS.flag);
    this.bonusUnits += 1;
    this.playSound('flag', index);
    this.flagsLit |= 1 << index;
    this.progress('flag');
    if (this.flagsLit !== 7) return;
    this.flagsLit = 0;
    this.score(POINTS.flags);
    this.setWind(this.player.wind + 1);
    if (this.bonusFactor < MAX_BONUS_FACTOR) this.bonusFactor += 1;
    this.say('bonusFactor', { factor: this.bonusFactor });
  }

  private finishRamp(index: number): void {
    this.combo = this.comboLeft > 0 && index !== this.lastRamp ? this.combo + 1 : 1;
    this.comboLeft = COMBO_SECONDS;
    this.lastRamp = index;
    this.bonusUnits += 2;
    this.playSound('ramp', index);
    if (this.isStorm) this.jackpot(POINTS.stormJackpot);
    else if (this.isMultiball) this.jackpot(POINTS.jackpot);
    else {
      this.score(POINTS.ramp * this.combo);
      if (this.combo > 1) this.say('combo', { factor: this.combo, points: POINTS.ramp * this.combo });
    }
    this.progress(index === 0 ? 'jetty' : 'stairs');
  }

  private enterCave(): void {
    const { player } = this;
    this.holeLeft[CAVE] = HOLE_SECONDS;
    this.score(POINTS.cave);
    this.playSound('cave');
    if (this.isExtraBallLit) {
      this.isExtraBallLit = false;
      player.extraBalls += 1;
      this.say('extraBall');
      this.playSound('extra');
    } else if (this.isStorm) this.jackpot(POINTS.stormJackpot);
    else if (this.rescue >= 0 || this.isMultiball) this.say('caveEcho', { points: POINTS.cave });
    else {
      const next = nextRescue(player.rescued, this.lastRescue);
      if (next < 0) this.startStorm();
      else this.startRescue(next);
    }
  }

  private startRescue(index: number): void {
    this.rescue = index;
    this.lastRescue = index;
    this.rescueCount = 0;
    this.rescueLeft = RESCUES[index].seconds;
    // Il faut trois bidons debout.
    if (RESCUES[index].goal === 'drum') this.world.drumsDown.fill(false);
    this.say('rescueStart', { ship: RESCUES[index].id });
    this.playSound('horn', 0);
  }

  private progress(goal: RescueGoal): void {
    if (this.rescue < 0 || RESCUES[this.rescue].goal !== goal) return;
    this.rescueCount += 1;
    this.version += 1;
    if (this.rescueCount < RESCUES[this.rescue].count) return;

    const { player } = this;
    const points = POINTS.rescue + 10_000 * rescuedCount(player) + 500 * Math.ceil(this.rescueLeft);
    player.rescued |= 1 << this.rescue;
    tried('flipper-sauver-navire');
    this.say('rescueDone', { ship: RESCUES[this.rescue].id, points });
    this.rescue = -1;
    this.bonusUnits += 10;
    this.score(points);
    this.playSound('rescue');
    this.setWind(player.wind + 1);
    if (rescuedCount(player) === 3) this.isExtraBallLit = true;
    if (rescuedCount(player) === RESCUES.length) this.say('stormReady');
  }

  private enterMaelstrom(ball: Ball): void {
    const { player, world } = this;
    if (this.isMultiball) {
      this.holeLeft[MAELSTROM] = HOLE_SECONDS;
      return;
    }
    this.score(POINTS.lock);
    this.playSound('maelstrom');
    if (player.locked === 0) {
      // La première bille disparaît au fond ; une autre prend sa place.
      player.locked = 1;
      ball.isActive = false;
      this.isFresh = true;
      world.serve();
      this.say('locked');
      return;
    }
    player.locked = 0;
    this.holeLeft[MAELSTROM] = HOLE_SECONDS;
    this.startMultiball();
    this.say('multiball');
  }

  private startMultiball(): void {
    this.world.isMaelstromOpen = false;
    this.pendingServes = 2;
    this.pendingLeft = 1;
    this.saveLeft = MULTIBALL_SAVE_SECONDS;
  }

  private startStorm(): void {
    this.isStorm = true;
    this.stormLeft = STORM_SECONDS;
    this.player.wind = MAX_WIND;
    this.startMultiball();
    this.say('stormStart');
    this.playSound('horn', 1);
  }

  private endStorm(): void {
    const { player } = this;
    this.isStorm = false;
    player.rescued = 0;
    player.nights += 1;
    player.wind = 3;
    this.lastRescue = -1;
    this.say('stormEnd', { nights: player.nights });
  }

  private jackpot(points: number): void {
    this.score(points);
    this.say('jackpot', { points });
    this.playSound('jackpot');
  }

  private setWind(wind: number): void {
    const { player } = this;
    const next = Math.max(0, Math.min(MAX_WIND, wind));
    this.calm = 0;
    if (next === player.wind) return;
    player.wind = next;
    this.version += 1;
    if (next < 10 || player.hasWonWindBall) return;
    player.hasWonWindBall = true;
    this.isExtraBallLit = true;
    this.say('extraBallLit');
  }

  private score(points: number): void {
    this.player.score += points;
    this.version += 1;
  }

  // Fin de bille --------------------------------------------------------------

  private drain(): void {
    if (this.phase !== 'playing') return;
    this.playSound('drain');
    if (this.saveLeft > 0 && !this.isTilted) {
      this.world.serve(true);
      this.say('saved');
      return;
    }
    if (this.world.activeBalls + this.pendingServes > 0) return;

    if (this.isStorm) this.endStorm();
    this.phase = 'bonus';
    this.bonusLeft = BONUS_SECONDS;
    this.releaseControls();
    const points = this.isTilted ? 0 : this.bonusUnits * POINTS.bonusUnit * this.bonusFactor;
    this.player.score += points;
    this.say(this.isTilted ? 'noBonus' : 'bonus', { points, factor: this.bonusFactor });
    if (!this.isTilted) this.playSound('bonus');
  }

  private nextTurn(): void {
    const next = nextPlayer(this.players, this.current);
    if (next >= 0) {
      const isSame = this.player.extraBalls > 0;
      this.current = next;
      this.beginBall();
      if (isSame) this.say('sameAgain', { player: next + 1 });
      return;
    }
    this.phase = 'over';
    this.say('over');
    this.playSound('over');
  }

  private say(key: string, values?: Message['values']): void {
    this.message = { key, values };
    this.messageLeft = MESSAGE_SECONDS;
    this.version += 1;
  }

  /** Sans nouvelle à annoncer, le panneau rappelle ce qu'il y a à faire. */
  private showGoal(): void {
    if (this.phase === 'over' || this.phase === 'bonus') return;
    let key = rescuedCount(this.player) === RESCUES.length ? 'stormReady' : 'goalCave';
    if (this.isTilted) key = 'tilt';
    else if (this.isStorm) key = 'goalStorm';
    else if (this.rescue >= 0) key = `goal_${RESCUES[this.rescue].goal}`;
    else if (this.isMultiball) key = 'goalMultiball';
    else if (this.isBallWaiting) key = 'goalLaunch';
    else if (this.isExtraBallLit) key = 'extraBallLit';
    else if (this.world.isMaelstromOpen) key = 'goalMaelstrom';
    this.message = { key };
    this.version += 1;
  }
}
