import { describe, expect, it } from 'vitest';

import { nextSpecies, population, SPECIES } from '../aquarium/species';
import { MINITEL, SAND, Tank, TANK_HEIGHT } from '../aquarium/tank';

const STEP = 1 / 30;
const WIDTH = 720;
const run = (tank: Tank, seconds: number, each?: () => void) => {
  for (let time = 0; time < seconds; time += STEP) {
    tank.update(STEP);
    each?.();
  }
};
const total = (visits: number) => population(visits).reduce((sum, { count }) => sum + count, 0);

describe('habitants du bac', () => {
  it('arrivent avec les visites, et ne repartent pas', () => {
    const steps = [0, 500, 1e3, 1e5, 5e6, 5e8, 5e10, 5e12, 1e15, 1e18, 1e24, Infinity].map(total);
    expect(steps).toEqual([...steps].sort((one, other) => one - other));
    expect(steps[0]).toBe(3);
    expect(population(Infinity).map(({ species }) => species.id)).toEqual(SPECIES.map(({ id }) => id));
    expect(total(Infinity)).toBeLessThan(80);
  });

  it('annoncent le suivant', () => {
    expect(nextSpecies(0)?.id).toBe('neon');
    expect(nextSpecies(1e3)?.id).toBe('clownfish');
    expect(nextSpecies(Infinity)).toBeUndefined();
  });

  it('gardent leur place quand il en vient d’autres', () => {
    const tank = new Tank(WIDTH, 0);
    const before = tank.fish.map(({ x }) => x);
    tank.populate(1e5);
    expect(tank.fish.slice(0, 3).map(({ x }) => x)).toEqual(before);
    expect(tank.fish.some(({ species }) => species.id === 'clownfish')).toBe(true);
  });
});

describe('vie du bac', () => {
  it('garde tout le monde dans l’eau, sauf les grands qui passent', () => {
    const tank = new Tank(WIDTH, Infinity);
    const residents = tank.fish.filter(({ species }) => species.habit !== 'passer');
    let isInside = true;
    run(tank, 180, () => {
      if (Math.random() < 0.02) tank.knock({ x: Math.random() * WIDTH, y: 200 });
      isInside &&= residents.every(({ x, y }) => x >= 0 && x <= WIDTH && y > 0 && y < TANK_HEIGHT);
    });
    expect(isInside).toBe(true);
  });

  it('fait passer le requin d’un bord à l’autre', () => {
    const tank = new Tank(WIDTH, 1e18);
    const shark = tank.fish.find(({ species }) => species.id === 'shark')!;
    const seen = { left: false, middle: false, right: false };
    run(tank, 150, () => {
      if (shark.x < 0) seen.left = true;
      else if (shark.x > WIDTH) seen.right = true;
      else seen.middle = true;
    });
    expect(seen).toEqual({ left: true, middle: true, right: true });
  });

  it('nourrit les poissons jusqu’à ce qu’ils n’aient plus faim', () => {
    const tank = new Tank(WIDTH, 0);
    tank.feed(WIDTH / 2);
    run(tank, 25);
    expect(tank.eaten).toBeGreaterThan(0);
    for (const fish of tank.fish) fish.belly = 1.2;
    const { eaten } = tank;
    tank.feed(WIDTH / 2);
    run(tank, 5);
    expect(tank.eaten).toBe(eaten);
    run(tank, 12);
    expect(tank.flakes.every(({ y }) => y >= 0 && y <= SAND + 60)).toBe(true);
  });

  it('amène les curieux devant la souris, puis les lasse', () => {
    const tank = new Tank(WIDTH, 0);
    const [fish] = tank.fish;
    Object.assign(fish, { x: 260, y: 200, vx: 0, vy: 0 });
    const distance = () => Math.hypot(fish.x - 360, fish.y - 200);
    let isBored = false;
    tank.pointer = { x: 360, y: 200, still: 0 };
    run(tank, 5);
    expect(distance()).toBeLessThan(fish.length);
    run(tank, 40, () => {
      if (tank.pointer) tank.pointer.still = 0;
      isBored ||= fish.bored > 0;
    });
    expect(isBored).toBe(true);
  });

  it('affole le banc quand on tape à la vitre, et gonfle le poisson-ballon', () => {
    const tank = new Tank(WIDTH, 5e8);
    run(tank, 3);
    const puffer = tank.fish.find(({ species }) => species.id === 'puffer')!;
    const speed = () => tank.fish.reduce((sum, { vx, vy }) => sum + Math.hypot(vx, vy), 0);
    const calm = speed();
    tank.knock({ x: WIDTH / 2, y: 200 });
    run(tank, 0.8);
    expect(speed()).toBeGreaterThan(calm * 1.8);
    expect(puffer.puff).toBeGreaterThan(0.9);
    run(tank, 9);
    expect(puffer.puff).toBeLessThan(0.1);
  });

  it('fait dormir le poisson-chat sur le Minitel', () => {
    const tank = new Tank(WIDTH, 5e12);
    const cat = tank.fish.find(({ species }) => species.id === 'catfish')!;
    cat.nap = 30;
    run(tank, 22);
    expect(Math.abs(cat.x - WIDTH * MINITEL.x)).toBeLessThan(MINITEL.width / 2);
    expect(Math.abs(cat.y - MINITEL.top)).toBeLessThan(30);
    expect(Math.hypot(cat.vx, cat.vy)).toBeLessThan(9);
  });

  it('suit la fenêtre qui change de largeur', () => {
    const tank = new Tank(WIDTH, Infinity);
    tank.resize(WIDTH / 2);
    run(tank, 1);
    expect(tank.fish.filter(({ species }) => species.habit !== 'passer').every(({ x }) => x <= WIDTH / 2)).toBe(true);
  });
});
