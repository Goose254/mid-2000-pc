import { describe, expect, it } from 'vitest';
import { Game, POINTS } from '../game';
import { World } from '../physics';
import { addHighScore, highScoreRank, newPlayer, nextPlayer, nextRescue, RESCUES } from '../rules';
import { DRUMS_Y, FLIPPER_PIVOTS, LANE_X, TABLE_HEIGHT, TABLE_WIDTH } from '../table';

/** Tirage reproductible. */
const seeded = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const FRAME = 1 / 60;
const at = (world: World, x: number, y: number, vx = 0, vy = 0) => Object.assign(world.serve()!, { x, y, vx, vy, wasInLane: false });

/** Lance dès qu'une bille attend, et relève les batteurs quand une bille passe dessus. */
const autoplay = (game: Game, random: () => number, seconds: number, onFrame: () => void) => {
  let pull = 0;
  for (let frame = 0; frame < seconds * 60; frame += 1) {
    if (game.isBallWaiting && pull <= 0) pull = 20 + Math.floor(random() * 50);
    game.setPlunger(pull > 1);
    pull -= 1;
    for (const side of [0, 1] as const) {
      const middle = FLIPPER_PIVOTS[side][0] + (side === 0 ? 38 : -38);
      game.setFlipper(side, game.world.balls.some((ball) => ball.isActive && ball.rail < 0 && ball.y > 715 && ball.y < 775 && Math.abs(ball.x - middle) < 32 && ball.vy > -50));
    }
    game.advance(FRAME);
    onFrame();
  }
};

describe('physique', () => {
  it.each(Array.from({ length: 12 }, (_, index) => index + 1))('garde la bille sur la table et ne la coince jamais (tirage %i)', (seed) => {
    const random = seeded(seed);
    const game = new Game(undefined, random);
    const still = [0, 0, 0];
    let longest = 0;
    let outside = 0;
    for (let round = 0; round < 3; round += 1) {
      if (game.phase !== 'playing') game.start(1);
      autoplay(game, random, 60, () => {
        game.world.balls.forEach((ball, index) => {
          if (!ball.isActive) return;
          if (!(ball.x > 5 && ball.x < TABLE_WIDTH - 5 && ball.y > 5 && ball.y < TABLE_HEIGHT)) outside += 1;
          const isIdle = ball.rail < 0 && ball.hole < 0 && ball.x < LANE_X && Math.hypot(ball.vx, ball.vy) < 12;
          still[index] = isIdle ? still[index] + FRAME : 0;
          longest = Math.max(longest, still[index]);
        });
      });
    }
    expect(outside).toBe(0);
    expect(longest).toBeLessThan(4);
  });

  it('ne laisse pas la bille traverser un mur à pleine vitesse', () => {
    const random = seeded(7);
    let outside = 0;
    for (let shot = 0; shot < 400; shot += 1) {
      const world = new World(() => undefined, random);
      const angle = random() * 2 * Math.PI;
      const ball = at(world, 200, 550, 2300 * Math.cos(angle), 2300 * Math.sin(angle));
      for (let step = 0; step < 600 && ball.isActive; step += 1) {
        world.step();
        if (!(ball.x > 14 && ball.y > 14 && ball.x < TABLE_WIDTH - 14)) outside += 1;
      }
    }
    expect(outside).toBe(0);
  });

  it('lance plus haut quand le ressort est plus tendu', () => {
    const reach = (seconds: number) => {
      const world = new World(() => undefined, seeded(1));
      const ball = world.serve()!;
      world.isPulling = true;
      for (let step = 0; step < seconds * 1200; step += 1) world.step();
      world.isPulling = false;
      let top = ball.y;
      for (let step = 0; step < 1800; step += 1) {
        world.step();
        top = Math.min(top, ball.y);
      }
      return { top, x: ball.x };
    };
    expect(reach(0.3).top).toBeGreaterThan(300);
    expect(reach(0.3).x).toBeGreaterThan(LANE_X);
    expect(reach(1.2).top).toBeLessThan(40);
    expect(reach(1.2).x).toBeLessThan(LANE_X);
  });

  it('retient une bille sur un batteur levé et la renvoie en haut quand il frappe', () => {
    const world = new World(() => undefined, seeded(1));
    const ball = at(world, 60, 690);
    world.flippers[0].isUp = true;
    for (let step = 0; step < 3600; step += 1) world.step();
    expect(ball.y).toBeLessThan(740);
    expect(Math.hypot(ball.vx, ball.vy)).toBeLessThan(5);
    world.flippers[0].isUp = false;
    for (let step = 0; step < 2400 && ball.x < 158; step += 1) world.step();
    world.flippers[0].isUp = true;
    let top = ball.y;
    for (let step = 0; step < 1800; step += 1) {
      world.step();
      top = Math.min(top, ball.y);
    }
    expect(top).toBeLessThan(330);
  });

  it('monte une passerelle avec de l’élan, en redescend sans', () => {
    for (const [speed, isOver] of [[1250, true], [500, false]] as const) {
      const events: string[] = [];
      const world = new World((kind) => events.push(kind), seeded(1));
      const ball = at(world, 288, 470, 0, -speed);
      for (let step = 0; step < 6000 && !events.includes('ramp') && ball.isActive; step += 1) world.step();
      expect(events.includes('ramp')).toBe(isOver);
    }
  });

  it('couche un bidon une seule fois', () => {
    let hits = 0;
    const world = new World((kind) => (hits += Number(kind === 'drum')), seeded(1));
    const y = (DRUMS_Y[1][0] + DRUMS_Y[1][1]) / 2;
    const ball = at(world, 70, y, -500);
    for (let step = 0; step < 240; step += 1) world.step();
    Object.assign(ball, { x: 70, y, vx: -500, vy: 0 });
    for (let step = 0; step < 240; step += 1) world.step();
    expect(hits).toBe(1);
    expect(world.drumsDown).toEqual([false, true, false]);
  });
});

describe('règles', () => {
  const started = (players = 1) => {
    const game = new Game(undefined, seeded(3));
    game.start(players);
    game.handle('enter', 0, game.world.balls[0]);
    return game;
  };
  const hit = (game: Game, kind: Parameters<Game['handle']>[0], index = 0, times = 1) => {
    for (let count = 0; count < times; count += 1) game.handle(kind, index, game.world.balls[0]);
  };
  /** Perd la bille en cours et passe le décompte du bonus. */
  const lose = (game: Game) => {
    game.saveLeft = 0;
    game.world.clear();
    hit(game, 'drain');
    game.advance(3);
  };

  it('secourt un navire dans le temps imparti', () => {
    const game = started();
    hit(game, 'cave');
    expect(RESCUES[game.rescue].id).toBe('trawler');
    hit(game, 'bumper', 0, RESCUES[0].count);
    expect(game.rescue).toBe(-1);
    expect(game.player.rescued).toBe(1);
    expect(game.message.key).toBe('rescueDone');
    expect(game.player.score).toBeGreaterThan(POINTS.rescue);
  });

  it('perd un navire de vue et propose le suivant', () => {
    const game = started();
    hit(game, 'cave');
    game.advance(61);
    expect(game.rescue).toBe(-1);
    expect(game.player.rescued).toBe(0);
    hit(game, 'cave');
    expect(game.rescue).toBe(1);
  });

  it('déclenche la grande tempête quand toute la flotte est au port', () => {
    const game = started();
    game.player.rescued = 63;
    hit(game, 'cave');
    expect(game.isStorm).toBe(true);
    const before = game.player.score;
    hit(game, 'ramp', 1);
    expect(game.player.score - before).toBe(POINTS.stormJackpot);
  });

  it('ouvre le tourbillon avec trois bidons, puis lâche trois billes', () => {
    const game = started();
    game.world.drumsDown.fill(true);
    hit(game, 'drum');
    expect(game.world.isMaelstromOpen).toBe(true);
    hit(game, 'maelstrom');
    expect(game.player.locked).toBe(1);
    expect(game.world.activeBalls).toBe(1);
    hit(game, 'maelstrom');
    game.advance(1.1);
    game.advance(1);
    expect(game.world.activeBalls).toBe(3);
  });

  it('augmente le multiplicateur avec les trois pavillons, que les batteurs font tourner', () => {
    const game = started();
    hit(game, 'flag', 0);
    game.setFlipper(1, true);
    expect(game.flagsLit).toBe(2);
    hit(game, 'flag', 0);
    hit(game, 'flag', 2);
    expect(game.bonusFactor).toBe(2);
    expect(game.flagsLit).toBe(0);
  });

  it('repêche une bille perdue aussitôt lancée', () => {
    const game = started();
    game.world.clear();
    hit(game, 'drain');
    expect(game.phase).toBe('playing');
    expect(game.world.activeBalls).toBe(1);
  });

  it('bloque la table à force de secousses, sans bonus', () => {
    const game = started();
    hit(game, 'inlane', 0, 5);
    for (let count = 0; count < 3; count += 1) game.nudge(1, 0);
    expect(game.isTilted).toBe(true);
    game.setFlipper(0, true);
    expect(game.world.flippers[0].isUp).toBe(false);
    const { score } = game.player;
    game.world.clear();
    hit(game, 'drain');
    expect(game.message.key).toBe('noBonus');
    expect(game.player.score).toBe(score);
  });

  it('fait jouer chacun son tour, trois billes par joueur', () => {
    const game = started(2);
    const turns: number[] = [];
    while (game.phase === 'playing' && turns.length < 20) {
      turns.push(game.current);
      lose(game);
    }
    expect(turns).toEqual([0, 1, 0, 1, 0, 1]);
    expect(game.phase).toBe('over');
  });

  it('rejoue une bille supplémentaire', () => {
    const game = started(2);
    game.isExtraBallLit = true;
    hit(game, 'cave');
    lose(game);
    expect([game.current, game.player.ball]).toEqual([0, 1]);
    lose(game);
    expect(game.current).toBe(1);
  });

  it('choisit le navire et le joueur suivants', () => {
    expect(nextRescue(0b000011, 5)).toBe(2);
    expect(nextRescue(0b111111, 0)).toBe(-1);
    const done = { ...newPlayer(), ball: 3 };
    expect(nextPlayer([done, { ...done, ball: 2 }], 0)).toBe(1);
    expect(nextPlayer([done, done], 1)).toBe(-1);
  });

  it('classe les cinq meilleurs scores', () => {
    const table = [500, 400, 300, 200, 100].map((score) => ({ name: 'A', score }));
    expect(highScoreRank(table, 100)).toBe(-1);
    expect(addHighScore(table, { name: 'B', score: 350 }).map(({ score }) => score)).toEqual([500, 400, 350, 300, 200]);
    expect(highScoreRank([], 0)).toBe(-1);
  });
});
