import { describe, expect, it } from 'vitest';

import { Body, touching, World } from '../apesanteur/physics';

const room = (width = 1200, height = 760) => new World(width, height);
const run = (world: World, seconds: number) => {
  for (let time = 0; time < seconds; time += 1 / 60) world.update(1 / 60);
};
const corners = ({ x, y, angle, halfWidth, halfHeight }: Body) =>
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([right, down]) => [
    x + right * halfWidth * Math.cos(angle) - down * halfHeight * Math.sin(angle),
    y + right * halfWidth * Math.sin(angle) + down * halfHeight * Math.cos(angle),
  ]);
const area = (world: World) => world.drops.reduce((sum, { halfWidth }) => sum + Math.PI * halfWidth ** 2, 0);

describe('rectangles qui se touchent', () => {
  const box = (x: number, y: number, angle = 0): Body => ({ ...new World(0, 0).add('box', 'box', x, y, 50, 30), angle });

  it('se voient quand ils se recouvrent, même tournés', () => {
    expect(touching(box(0, 0), box(120, 0))).toHaveLength(0);
    expect(touching(box(0, 0), box(95, 0))).toHaveLength(2);
    // Debout sur sa pointe, il atteint ce qu'à plat il ne touchait pas.
    expect(touching(box(0, 0), box(0, 70))).toHaveLength(0);
    expect(touching(box(0, 0), box(0, 70, Math.PI / 4))).not.toHaveLength(0);
  });

  it('se repoussent du bon côté', () => {
    const [first] = touching(box(0, 0), box(95, 0));
    expect([first.nx, first.ny]).toEqual([1, 0]);
    expect(first.depth).toBeCloseTo(5);
  });
});

describe('sans pesanteur', () => {
  it('un choc rend l’élan de l’un à l’autre', () => {
    const world = room();
    const one = world.add('un', 'box', 300, 300, 40);
    const other = world.add('deux', 'box', 500, 300, 40);
    one.vx = 300;
    run(world, 0.8);
    expect(other.vx).toBeGreaterThan(180);
    expect(one.vx).toBeLessThan(120);
    expect(one.vx + other.vx).toBeGreaterThan(260);
    expect(one.vx + other.vx).toBeLessThan(310);
  });

  it('tout reste dans la pièce, et rien ne s’arrête tout à fait', () => {
    const world = room();
    for (let index = 0; index < 14; index += 1) {
      const body = world.add(`icône-${index}`, 'box', 60 + (index % 7) * 110, 60 + Math.floor(index / 7) * 100, 40, 34);
      Object.assign(body, { vx: 260 - index * 40, vy: index * 30 - 200, spin: index - 7 });
    }
    for (const [index, size] of [260, 200, 150].entries()) Object.assign(world.add(`fenêtre-${index}`, 'box', 400 + index * 160, 420, size, size * 0.7), { vx: 90 - index * 80, vy: -60, spin: 0.4 });
    run(world, 40);
    for (const body of world.bodies) {
      for (const [x, y] of corners(body)) {
        expect(x).toBeGreaterThan(-14);
        expect(x).toBeLessThan(world.width + 14);
        expect(y).toBeGreaterThan(-14);
        expect(y).toBeLessThan(world.height + 14);
      }
    }
    expect(world.bodies.some(({ vx, vy }) => Math.hypot(vx, vy) > 4)).toBe(true);
  });

  it('deux fenêtres superposées se traversent tant qu’elles se recouvrent', () => {
    const world = room();
    const under = world.add('dessous', 'box', 400, 300, 150, 100);
    const over = world.add('dessus', 'box', 450, 340, 150, 100);
    run(world, 0.3);
    expect(Math.hypot(under.vx, under.vy)).toBeLessThan(10);
    // Séparées, elles redeviennent solides l'une pour l'autre.
    over.x = 900;
    run(world, 0.1);
    over.vx = -500;
    run(world, 0.8);
    expect(under.vx).toBeLessThan(-60);
  });

  it('la souris posée sur une fenêtre l’arrête et la redresse', () => {
    const world = room();
    const window = Object.assign(world.add('fenêtre', 'box', 600, 380, 200, 140), { angle: 0.9, spin: 0.6, vx: 60, isCalm: true });
    run(world, 2.5);
    expect(Math.abs(window.angle)).toBeLessThan(0.02);
    expect(Math.hypot(window.vx, window.vy)).toBeLessThan(6);
  });

  it('une fenêtre tenue à la main bouscule les autres sans dévier', () => {
    const world = room();
    const held = Object.assign(world.add('tenue', 'box', 300, 300, 100, 80), { isHeld: true, vx: 400 });
    const icon = world.add('icône', 'box', 460, 300, 40, 34);
    for (let time = 0; time < 0.5; time += 1 / 60) {
      held.x += 400 / 60;
      world.update(1 / 60);
    }
    expect(icon.vx).toBeGreaterThan(300);
    expect(held.vx).toBe(400);
  });

  it('la fenêtre du navigateur secouée, ce qui flotte se retrouve contre le mur', () => {
    const world = room();
    const icon = world.add('icône', 'box', 600, 300, 40, 34);
    world.jolt(900, 0);
    run(world, 0.8);
    expect(icon.x).toBeLessThan(400);
  });
});

describe('avec pesanteur', () => {
  it('tout tombe sur la barre des tâches et finit par ne plus bouger', () => {
    const world = room();
    world.gravity = 1500;
    const big = world.add('fenêtre', 'box', 600, 400, 220, 150);
    const small = world.add('icône', 'box', 610, 60, 40, 34);
    run(world, 6);
    expect(big.y).toBeCloseTo(world.height - 150, -1);
    expect(small.y).toBeCloseTo(world.height - 300 - 34, -1);
    expect(Math.hypot(big.vx, big.vy) + Math.hypot(small.vx, small.vy)).toBeLessThan(12);
  });

  it('à l’envers, tout monte', () => {
    const world = room();
    world.gravity = -1500;
    const icon = world.add('icône', 'box', 600, 500, 40, 34);
    run(world, 4);
    expect(icon.y).toBeCloseTo(34, -1);
  });
});

describe('café', () => {
  it('éclate sur un choc sans en perdre une goutte', () => {
    const world = room();
    world.spill(600, 300, 900, 0, 34);
    const before = area(world);
    run(world, 1.2);
    expect(world.drops.length).toBeGreaterThan(1);
    expect(area(world)).toBeCloseTo(before, 3);
  });

  it('se rassemble quand les gouttes se touchent doucement', () => {
    const world = room();
    world.spill(400, 300, 30, 0, 20);
    world.spill(470, 300, -30, 0, 15);
    const before = area(world);
    run(world, 2);
    expect(world.drops).toHaveLength(1);
    expect(area(world)).toBeCloseTo(before, 3);
  });

  it('ne remplit jamais l’écran de gouttes', () => {
    const world = room();
    for (let index = 0; index < 12; index += 1) world.spill(100 + index * 90, 200 + (index % 3) * 120, 1500, 700 - index * 100, 34);
    run(world, 10);
    expect(world.drops.length).toBeLessThanOrEqual(44);
  });
});
