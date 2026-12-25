import { describe, expect, it } from 'vitest';

import type { WindowInfo } from '@/common/types/window';
import { Ball, RADIUS } from '../pixel/ball';
import { Action, Cat, MUZZLE, poseOf, World } from '../pixel/cat';
import { groundsOf, Ledge, ledgesOf, TASKBAR } from '../pixel/ledges';
import { spotOf } from '../pixel/poses';

const AREA = { width: 1280, height: 690 };
const STEP = 1 / 60;

/** Tirages reproductibles. */
const dice = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const windowAt = (id: string, x: number, y: number, width = 400, height = 300, more: Partial<WindowInfo> = {}): WindowInfo =>
  ({ id, position: { x, y }, size: { width, height }, isMinimized: false, isMaximized: false, isFullScreen: false, zIndex: 1, ...more }) as WindowInfo;

const taskbar: Ledge = { id: TASKBAR, x: 0, y: AREA.height, width: AREA.width, z: 10001 };

const world = (windows: WindowInfo[] = [], more: Partial<World> = {}): World => ({
  ...AREA,
  grounds: groundsOf(windows, AREA),
  ledges: ledgesOf(windows, AREA),
  pointer: { x: -500, y: -500, speed: 0, stillFor: 0 },
  toy: null,
  bowl: null,
  isNight: false,
  ...more,
});

/** Laisse passer du temps ; rend les actions vues. */
const live = (cat: Cat, seconds: number, scene: World | ((time: number) => World), until?: () => boolean): Set<Action> => {
  const seen = new Set<Action>();
  for (let time = 0; time < seconds; time += STEP) {
    cat.update(STEP, typeof scene === 'function' ? scene(time) : scene);
    seen.add(cat.action);
    if (until?.()) break;
  }
  return seen;
};

const landed = (windows: WindowInfo[] = [], seed = 7, x = 640): Cat => {
  const cat = new Cat(x, dice(seed));
  live(cat, 5, world(windows), () => cat.action === 'sit' || cat.action === 'wash');
  return cat;
};

describe('Où Pixel peut marcher', () => {
  it('garde le haut des fenêtres ouvertes et la barre des tâches', () => {
    const windows = [windowAt('a', 100, 200), windowAt('b', 600, 20), windowAt('c', 600, 300, 300, 200, { isMinimized: true }), windowAt('d', 0, 0, 1280, 690, { isMaximized: true, zIndex: 0 })];
    expect(ledgesOf(windows, AREA).map(({ id }) => id)).toEqual(['a', TASKBAR]);
  });

  it('retire ce qu’une autre fenêtre recouvre, sans l’oublier pour qui s’y trouve', () => {
    const windows = [windowAt('dessous', 100, 200, 600), windowAt('dessus', 300, 100, 200, 300, { zIndex: 5 })];
    const parts = ledgesOf(windows, AREA).filter(({ id }) => id === 'dessous');
    expect(parts.map(({ x, width }) => [x, width])).toEqual([[100, 200], [500, 200]]);
    expect(groundsOf(windows, AREA).find(({ id }) => id === 'dessous')).toMatchObject({ x: 100, width: 600 });
  });
});

describe('Pixel', () => {
  it('tombe du haut de l’écran sur la barre des tâches', () => {
    const cat = landed();
    expect(cat.ledge).toBe(TASKBAR);
    expect(cat.y).toBe(AREA.height);
  });

  it('tombe au bas de l’écran quand la barre des tâches disparaît, et remonte avec elle', () => {
    const cat = landed();
    const screen = { ...AREA, height: AREA.height + 30 };
    const seen = live(cat, 1, { ...world(), ...screen, grounds: groundsOf([], screen), ledges: ledgesOf([], screen) }, () => cat.action === 'land');
    expect([...seen]).toEqual(['fall', 'land']);
    expect(cat.y).toBe(screen.height);
    live(cat, 0.3, world());
    expect([cat.ledge, cat.y]).toEqual([TASKBAR, AREA.height]);
  });

  it('se lave après une grande chute, comme si de rien n’était', () => {
    const cat = new Cat(640, dice(3));
    const seen = live(cat, 4, world(), () => cat.action === 'wash');
    expect([...seen].slice(0, 3)).toEqual(['fall', 'land', 'wash']);
  });

  it('accourt quand on l’appelle, et saute sur la fenêtre', () => {
    const windows = [windowAt('a', 900, 300)];
    const cat = landed(windows, 7, 200);
    cat.call(1000, 290, world(windows));
    const seen = live(cat, 20, world(windows), () => cat.action === 'meow' && cat.ledge === 'a');
    expect(seen).toContain('run');
    expect(seen).toContain('leap');
    expect(cat.ledge).toBe('a');
    expect(cat.y).toBe(300);
    expect(Math.abs(cat.x - 1000)).toBeLessThan(10);
  });

  it('suit la fenêtre qu’on déplace, et tombe si on la ferme', () => {
    const windows = [windowAt('a', 300, 300)];
    const cat = landed(windows, 7, 450);
    expect(cat.ledge).toBe('a');
    const from = cat.x;
    live(cat, 0.4, (time) => world([windowAt('a', 300 + time * 200, 300)]));
    expect(cat.ledge).toBe('a');
    expect(cat.x).toBeGreaterThan(from + 50);
    live(cat, 0.1, world());
    expect(cat.action).toBe('fall');
    live(cat, 3, world(), () => cat.ledge === TASKBAR);
    expect(cat.ledge).toBe(TASKBAR);
  });

  it('lâche prise quand on secoue la fenêtre', () => {
    const cat = landed([windowAt('a', 300, 300)], 7, 450);
    cat.update(STEP, world([windowAt('a', 300, 100)]));
    expect(cat.action).toBe('fall');
  });

  it('ronronne quand on la caresse, pas quand la souris ne fait que passer', () => {
    const cat = landed();
    for (let index = 0; index < 5; index += 1) cat.pet();
    expect(cat.action).not.toBe('purr');
    for (let index = 0; index < 12; index += 1) cat.pet();
    expect(cat.action).toBe('purr');
    live(cat, 1.2, world());
    expect(cat.events).toContain('heart');
  });

  it('se laisse porter et lancer', () => {
    const cat = landed();
    cat.grab(300, 200);
    live(cat, 2, world());
    expect([cat.action, cat.x, cat.y]).toEqual(['hang', 300, 200]);
    cat.release(9000, 0);
    live(cat, 4, world(), () => cat.ledge === TASKBAR);
    expect(cat.x).toBeGreaterThan(400);
    expect(cat.x).toBeLessThanOrEqual(AREA.width);
  });

  it('mange, puis se lave', () => {
    const cat = landed([], 7, 200);
    const seen = live(cat, 40, world([], { bowl: { x: 700 } }), () => cat.events.includes('eaten'));
    expect(seen).toContain('eat');
    expect(cat.action).toBe('wash');
  });

  it.each([
    ['la gauche', 200],
    ['la droite', 1100],
    ['juste derrière', 708],
  ])('mange le museau dans la gamelle, venue de %s', (_, from) => {
    const cat = landed([], 7, from);
    live(cat, 40, world([], { bowl: { x: 700 } }), () => cat.action === 'eat');
    expect(cat.action).toBe('eat');
    expect(cat.x + cat.facing * MUZZLE).toBeCloseTo(700);
  });

  it('descend d’une fenêtre pour manger au bon endroit', () => {
    const scene = world([windowAt('a', 100, 300)], { bowl: { x: 900 } });
    const cat = landed([windowAt('a', 100, 300)], 7, 300);
    expect(cat.ledge).toBe('a');
    live(cat, 40, scene, () => cat.action === 'eat');
    expect([cat.ledge, cat.action]).toEqual([TASKBAR, 'eat']);
    expect(cat.x + cat.facing * MUZZLE).toBeCloseTo(900);
  });

  it('dort tant qu’on ne la réveille pas', () => {
    const cat = landed();
    cat.setAsleep(true);
    live(cat, 120, world());
    expect([cat.isAsleep, cat.isKeptAsleep]).toEqual([true, true]);
    cat.poke();
    expect([cat.action, cat.isKeptAsleep]).toEqual(['meow', false]);
  });

  it('court après la pelote et lui donne un coup de patte', () => {
    const cat = landed([], 7, 300);
    const ball = new Ball(900, AREA.height - RADIUS, 0, 0);
    let bats = 0;
    live(cat, 40, () => {
      ball.update(STEP, [taskbar], AREA.width);
      if (cat.events.splice(0).includes('bat')) {
        bats += 1;
        ball.bat(cat.facing, () => 0.5);
      }
      return world([], { toy: ball });
    }, () => bats === 3);
    expect(bats).toBe(3);
  });

  it('vit dix minutes parmi des fenêtres qui s’ouvrent et se ferment, sans sortir de l’écran', () => {
    const cat = new Cat(640, dice(11));
    const roll = dice(5);
    let windows: WindowInfo[] = [];
    const seen = live(cat, 600, (time) => {
      if (Math.floor(time / 9) !== Math.floor((time - STEP) / 9)) {
        windows = roll() < 0.4 ? windows.slice(1) : [...windows.slice(-3), windowAt(`w${time}`, roll() * 900 - 60, 60 + roll() * 500, 200 + roll() * 500, 300, { zIndex: Math.floor(time) })];
      }
      expect(cat.x).toBeGreaterThanOrEqual(-60);
      expect(cat.x).toBeLessThanOrEqual(AREA.width + 60);
      expect(cat.y).toBeLessThanOrEqual(AREA.height + 210);
      expect(spotOf(poseOf(cat)).x).toBeGreaterThanOrEqual(0);
      return world(windows);
    });
    for (const action of ['sit', 'walk', 'run', 'wash', 'leap', 'land', 'crouch', 'lie'] as Action[]) expect(seen, action).toContain(action);
  });

  it('ne demande que des poses de la planche', () => {
    const actions: Action[] = ['sit', 'wash', 'lie', 'sleep', 'purr', 'meow', 'play', 'eat', 'hold', 'walk', 'run', 'crouch', 'leap', 'fall', 'land', 'hang', 'hide', 'peek'];
    const cat = new Cat(0);
    for (const action of actions)
      for (const look of [-1, 0, 1] as const)
        for (let since = 0; since < 6; since += 0.05) {
          Object.assign(cat, { action, look, since });
          const pose = poseOf(cat);
          expect(pose === 'sit0' || spotOf(pose).x + spotOf(pose).y > 0, `${action} : ${pose}`).toBe(true);
        }
  });
});

describe('La pelote', () => {
  it('rebondit, roule et s’arrête', () => {
    const ball = new Ball(100, 100, 300, 0);
    for (let time = 0; time < 8; time += STEP) ball.update(STEP, [taskbar], AREA.width);
    expect(ball.isMoving).toBe(false);
    expect(ball.y).toBe(AREA.height - RADIUS);
    expect(ball.x).toBeGreaterThan(300);
  });
});
