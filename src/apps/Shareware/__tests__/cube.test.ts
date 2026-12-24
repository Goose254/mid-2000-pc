import { describe, expect, it } from 'vitest';

import '@/i18n';
import { deskOf, DESKS, Motion } from '../cube/motion';
import { answer, Reply, ShellWorld } from '../cube/shell';

const run = (motion: Motion, seconds: number, step = 1 / 60): void => {
  for (let time = 0; time < seconds; time += step) motion.update(step);
};

describe('le cube tourne', () => {
  it('un quart de tour mène au bureau de droite, face à nous, sans dépasser', () => {
    const motion = new Motion();
    motion.turn(1);
    let furthest = 0;
    for (let frame = 0; frame < 90; frame += 1) {
      motion.update(1 / 60);
      furthest = Math.min(furthest, motion.yaw);
    }
    expect(motion.isSettled).toBe(true);
    expect(motion.desk).toBe(1);
    expect(motion.yaw).toBeCloseTo(-90, 0);
    expect(furthest).toBeGreaterThan(-90.5);
  });

  it('les quarts de tour s\'additionnent, et le quatrième ramène au premier bureau', () => {
    const motion = new Motion();
    for (let time = 0; time < DESKS; time += 1) {
      motion.turn(1);
      run(motion, 0.1);
    }
    expect(motion.aimedDesk).toBe(0);
    run(motion, 1.5);
    expect(motion.yaw).toBeCloseTo(-360, 0);
    expect(motion.desk).toBe(0);
  });

  it('recule au milieu d\'un quart de tour, et pas à l\'arrivée', () => {
    const motion = new Motion();
    expect(motion.stepBack).toBe(0);
    motion.yaw = -45;
    expect(motion.stepBack).toBeGreaterThan(0.3);
    motion.yaw = -90;
    expect(motion.stepBack).toBeCloseTo(0);
  });

  it('reste calme avec des images lentes', () => {
    const motion = new Motion();
    motion.turn(-1);
    run(motion, 2, 0.04);
    expect(motion.isSettled).toBe(true);
    expect(motion.desk).toBe(3);
  });

  it('vu en entier, il tourne tout seul jusqu\'à ce qu\'on le touche', () => {
    const motion = new Motion();
    motion.look();
    run(motion, 3);
    expect(motion.isSettled).toBe(false);
    expect(motion.yaw).toBeLessThan(-15);
    motion.grab();
    const { yaw } = motion;
    run(motion, 1);
    expect(motion.yaw).toBe(yaw);
    motion.release(0, 0);
    run(motion, 2);
    expect(motion.yaw).toBeCloseTo(yaw);
  });

  it('on voit le dessus et le dessous, sans passer de l\'autre côté', () => {
    const motion = new Motion();
    motion.look();
    motion.grab();
    motion.drag(0, 500);
    expect(motion.pitch).toBeLessThan(90);
    motion.drag(0, -900);
    expect(motion.pitch).toBeGreaterThan(-90);
  });

  it('entre dans un bureau par le plus court chemin', () => {
    const motion = new Motion();
    motion.look();
    motion.grab();
    motion.drag(-700, 0);
    motion.release(0, 0);
    motion.enter(3);
    run(motion, 1.5);
    expect(motion.desk).toBe(3);
    expect(Math.abs(motion.yaw + 700)).toBeLessThan(180);
    expect(motion.distance).toBeCloseTo(0, 2);
  });

  it('compte les bureaux dans les deux sens', () => {
    expect([-5, -1, 0, 3, 4, 9].map(deskOf)).toEqual([3, 3, 0, 3, 0, 1]);
  });
});

describe('le terminal de root66', () => {
  const visited: number[] = [];
  const world: ShellWorld = { programs: ['notepad.exe', 'cube.exe'], now: new Date(2005, 9, 13, 2, 14), minutes: 7, goTo: (desk) => visited.push(desk), spin: () => visited.push(-1) };
  const textOf = (line: string): string => (answer(line, world) as { text: string }).text;

  it('répond à toutes ses commandes sans texte manquant', () => {
    const lines = ['help', 'ls', 'cat', 'cat TODO', 'cat rien', 'cd ..', 'cd rien', 'ps', 'date', 'uptime', 'echo a b', 'apt-get install x', 'apt-get moo', 'cowsay', 'fortune', 'kill 1', 'ping x', 'uname -a', 'whoami', 'sudo su', 'rm -rf /', 'make x', 'wine', 'startx', 'man', 'dir', 'vim', 'nimporte'];
    for (const line of lines) {
      const text = textOf(line);
      expect(text, line).not.toBe('');
      expect(text, line).not.toMatch(/\{\{|cube\.shell/);
    }
  });

  it('donne ce qu\'on lui demande', () => {
    expect(textOf('echo  bonjour   toi')).toBe('bonjour toi');
    expect(textOf('ps')).toContain('notepad.exe');
    expect(textOf('cat todo')).toBe(textOf('cat TODO'));
    expect(textOf('DIR')).toContain('DIR');
    expect(textOf('   ')).toBe('');
    expect((answer('sl', world) as Exclude<Reply, { text: string }>).does).toBe('train');
  });

  it('« cd » change de bureau', () => {
    const [first] = textOf('ls').split(/\s+/).filter((name) => name.endsWith('/'));
    answer(`cd ${first}`, world);
    answer(`cd ${first.replace('1/', '3')}`, world);
    expect(visited).toEqual([0, 2]);
  });
});
