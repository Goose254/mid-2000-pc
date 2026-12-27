import { afterEach, describe, expect, it, vi } from 'vitest';
import { driveSamples } from '@/common/sound/driveNoise';
import { currentWork, forgetCache, listen, noteProgram, noteRead, noteWrite, startWork } from '../activity';
import { composeCrackle, crackleWait, FRAME, PhoneNearby } from '../crackle';
import { IDLE, KICK, Spin, spinOn, STILL } from '../fan';
import { gainOf } from '../settings';
import { noiseOf } from '../stages';
import { seeded } from './seeded';

const after = (spin: Spin, demand: Parameters<typeof spinOn>[1], seconds: number): Spin => {
  let next = spin;
  for (let time = 0; time < seconds; time += 0.25) next = spinOn(next, demand, 0.25);
  return next;
};

describe('ventilateur et plateau', () => {
  it('part à fond à la mise en marche, puis se calme', () => {
    const start: Spin = { ...STILL, kick: KICK };
    const roaring = after(start, { isOn: true, load: 0 }, KICK);
    const calm = after(start, { isOn: true, load: 0 }, 15);
    expect(roaring.fan).toBeGreaterThan(0.9);
    expect(calm.fan).toBeCloseTo(IDLE.fan, 1);
    expect(calm.platter).toBeGreaterThan(0.99);
  });

  it('monte lentement sous la charge, et redescend', () => {
    const demand = { isOn: true, load: 1 };
    const [early, late] = [after(IDLE, demand, 4), after(IDLE, demand, 90)];
    expect(early.fan - IDLE.fan).toBeLessThan(0.08);
    expect(late.fan).toBeGreaterThan(0.9);
    expect(after(late, { isOn: true, load: 0 }, 240).fan).toBeCloseTo(IDLE.fan, 1);
  });

  it('s’arrête avec le courant', () => {
    const off = after(IDLE, { isOn: false, load: 1 }, 14);
    expect(off.fan).toBeLessThan(0.01);
    expect(off.platter).toBeLessThan(0.02);
  });

  it('laisse le plateau s’arrêter seul', () => {
    const asleep = after(IDLE, { isOn: true, isPlatterOn: false, load: 0 }, 20);
    expect(asleep.platter).toBeLessThan(0.01);
    expect(asleep.fan).toBeCloseTo(IDLE.fan, 1);
  });

  it('donne le même état quel que soit le pas', () => {
    const demand = { isOn: true, load: 0.7 };
    expect(spinOn(IDLE, demand, 1).heat).toBeCloseTo(after(IDLE, demand, 1).heat, 6);
  });
});

describe('parasites du téléphone', () => {
  it('durent d’une à deux secondes, en « tac » puis en un long « bzzz »', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const { bursts, length } = composeCrackle(seeded(seed));
      expect(length).toBeGreaterThan(0.9);
      expect(length).toBeLessThan(2);
      const last = bursts[bursts.length - 1];
      expect(last.frames).toBeGreaterThan(50);
      bursts.slice(1).forEach(({ at }, index) => expect(at).toBeGreaterThan(bursts[index].at + bursts[index].frames * FRAME));
    }
  });

  it('précèdent le message sans jamais le retarder', () => {
    const crackle = composeCrackle(seeded(1));
    const wait = crackleWait(crackle, 3000)!;
    const end = wait + crackle.length * 1000;
    expect(end).toBeLessThan(3000);
    expect(end).toBeGreaterThan(2700);
    expect(crackleWait(crackle, 800)).toBeNull();
  });

  it('annoncent certains messages, jamais deux de suite, ni trop rarement', () => {
    const phone = new PhoneNearby(seeded(2));
    const heard = Array.from({ length: 400 }, () => (phone.announces() ? 'x' : '.')).join('');
    expect(heard).not.toContain('xx');
    expect(heard).not.toContain('....');
    expect(heard.split('x').length / heard.length).toBeLessThan(0.45);
    const unlucky = new PhoneNearby(() => 0.99);
    expect([1, 2, 3].map(() => unlucky.announces())).toEqual([false, false, true]);
  });
});

describe('activité', () => {
  const ear = { disk: vi.fn(), floppy: vi.fn(), work: vi.fn() };
  afterEach(() => vi.clearAllMocks());

  it('ne lit qu’une fois ce que Windows garde en mémoire', () => {
    listen(ear);
    forgetCache();
    noteRead('C:\\boot.ini', 200);
    noteRead('c:\\BOOT.INI', 200);
    expect(ear.disk).toHaveBeenCalledTimes(1);
    forgetCache();
    noteRead('C:\\boot.ini', 200);
    expect(ear.disk).toHaveBeenCalledTimes(2);
  });

  it('distingue le disque dur, la disquette et le reste', () => {
    noteRead('A:\\');
    expect(ear.floppy).toHaveBeenCalledTimes(1);
    noteRead('\\\\SALON\\Documents');
    noteRead('D:\\');
    expect(ear.disk).not.toHaveBeenCalled();
    noteWrite();
    expect(ear.disk).toHaveBeenCalledTimes(1);
  });

  it('un programme déjà ouvert revient plus vite', () => {
    forgetCache();
    noteProgram('sol.exe');
    noteProgram('sol.exe');
    const [[first], [second]] = ear.disk.mock.calls as [number][];
    expect(second).toBeLessThan(first / 3);
  });

  it('retient le travail le plus exigeant, et l’oublie quand il finit', () => {
    const [endCopy, endDefrag] = [startWork('copy'), startWork('defrag')];
    expect(currentWork().effort).toBe(0.9);
    endDefrag();
    endDefrag();
    expect(currentWork().effort).toBe(0.65);
    endCopy();
    expect(currentWork()).toEqual({ effort: 0, load: 0 });
    expect(ear.work).toHaveBeenCalledTimes(4);
  });

  it('gratte pendant le chargement de Windows, pas quand le PC est éteint', () => {
    expect(noiseOf('windows-boot').work).toBe('boot');
    expect(noiseOf('desktop')).toMatchObject({ isWindows: true });
    expect(noiseOf('poweroff')).toEqual({});
  });
});

describe('niveaux', () => {
  it('le réglage va du silence au plus fort, neutre au milieu', () => {
    expect(gainOf({ isOn: false, level: 1 })).toBe(0);
    expect(gainOf({ isOn: true, level: 0 })).toBe(0);
    expect(gainOf({ isOn: true, level: 0.5 })).toBe(1);
    expect(gainOf({ isOn: true, level: 1 })).toBeLessThan(3);
  });

  it.each(['floppy', 'floppyOut', 'disc', 'tray', 'button'] as const)('le bruit « %s » ne sature pas et ne claque pas aux bords', (name) => {
    const samples = driveSamples(name, 44_100);
    const peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
    expect(peak).toBeGreaterThan(0.02);
    // Le bruit est tiré au hasard : une pointe à 0,37 arrive, la saturation est à 1.
    expect(peak).toBeLessThan(0.5);
    expect(Math.abs(samples[0])).toBeLessThan(0.001);
    expect(Math.abs(samples[samples.length - 1])).toBeLessThan(0.001);
  });
});
