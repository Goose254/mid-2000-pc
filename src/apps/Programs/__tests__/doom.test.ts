import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import '@/i18n';
import { useFsStore } from '@/common/fs';
import { isProgramData } from '../exe/data';
import { parseProgram } from '../exe/format';
import { prepareInstallation, uninstall } from '../setup/install';
import type { Call } from '../runtime/protocol';
import { programBytes, putSetup, startProgram } from './programs';

const WAD = 'programs/doom/wad/doom1.wad';

type Doom = Awaited<ReturnType<typeof startProgram>>;

/** Lance Doom et lui donne ses fichiers ; ceux qui manquent sont introuvables. */
const startDoom = async (files: Record<string, string | Uint8Array> = { 'doom1.wad': new Uint8Array(readFileSync(WAD)) }): Promise<Doom> => {
  const doom = await startProgram('doom');
  for (const call of doom.calls()) {
    if (call.name !== 'readFile') continue;
    const data = files[call.path];
    doom.send({ kind: 'read', id: call.id, ...(data === undefined ? { b: 1 } : { data }) });
  }
  return doom;
};

const only = <Name extends Call['name']>(calls: Call[], name: Name) => calls.filter((call): call is Extract<Call, { name: Name }> => call.name === name);

describe('Doom', () => {
  let now = 0;
  beforeEach(() => {
    now = 1000;
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    vi.spyOn(performance, 'now').mockImplementation(() => (now += 0.01));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Laisse tourner le jeu, dix millisecondes à la fois. */
  const run = (doom: Doom, milliseconds: number): Call[] => {
    const calls: Call[] = [];
    for (const end = now + milliseconds; now < end; ) {
      now += 10;
      calls.push(...doom.send({ kind: 'timer', id: 1 }));
    }
    return calls;
  };
  const tap = (doom: Doom, code: string, key = code): Call[] => {
    doom.send({ kind: 'press', data: `${code}\n${key}` });
    const calls = run(doom, 60);
    doom.send({ kind: 'release', data: `${code}\n${key}` });
    return [...calls, ...run(doom, 60)];
  };
  const startLevel = (doom: Doom) => {
    run(doom, 300);
    ['Escape', 'Enter', 'Enter', 'Enter'].forEach((code) => tap(doom, code));
    run(doom, 2000);
  };

  it('montre son écran titre et joue sa musique', async () => {
    const doom = await startDoom();
    const calls = run(doom, 1500);
    const frames = only(calls, 'frame');
    // Trente-cinq images par seconde au plus.
    expect(frames.length).toBeGreaterThan(20);
    expect(frames.length).toBeLessThan(60);
    const last = frames[frames.length - 1];
    expect([last.width, last.height, last.data.length]).toEqual([320, 200, 320 * 200 * 4]);
    expect(new Set(new Uint32Array(last.data.buffer)).size).toBeGreaterThan(50);
    expect(only(calls, 'audio').some(({ data }) => data.some((value) => Math.abs(value) > 500))).toBe(true);
  });

  it('enregistre une partie et la retrouve', async () => {
    const doom = await startDoom();
    startLevel(doom);
    tap(doom, 'F2');
    tap(doom, 'Enter');
    tap(doom, 'KeyA', 'a');
    const [saved] = only(tap(doom, 'Enter'), 'writeFile');
    expect(saved).toMatchObject({ path: 'doomsav0.dsg' });
    expect(new TextDecoder().decode(saved.data.subarray(0, 1)).toLowerCase()).toBe('a');

    const again = await startDoom({ 'doom1.wad': new Uint8Array(readFileSync(WAD)), 'doomsav0.dsg': saved.data });
    run(again, 300);
    tap(again, 'F3');
    tap(again, 'Enter');
    run(again, 500);
    // En jeu, il veut la souris ; à l'écran titre, non.
    expect(only(again.calls(), 'captureMouse').at(-1)).toMatchObject({ isOn: true });
    expect(again.messages.some(({ type }) => type === 'crash')).toBe(false);
  }, 20_000);

  it('garde ses réglages, et finit sans planter', async () => {
    const doom = await startDoom();
    run(doom, 300);
    doom.send({ kind: 'command', id: 5 });
    const calls = doom.send({ kind: 'close' });
    const [settings] = only(calls, 'writeFile');
    expect(settings.path).toBe('doom.ini');
    const text = new TextDecoder().decode(settings.data);
    expect(text).toMatch(/screen_width\s+320\r\n/);
    expect(calls.at(-1)).toEqual({ name: 'quit' });
    expect(doom.messages.some(({ type }) => type === 'crash')).toBe(false);

    const again = await startDoom({ 'doom1.wad': new Uint8Array(readFileSync(WAD)), 'doom.ini': text });
    expect(only(again.calls(), 'window').at(-1)).toMatchObject({ width: 320, height: 240 });
  });

  it.each([
    ['absent', {}],
    ['abîmé', { 'doom1.wad': 'bonjour' }],
  ])('explique un doom1.wad %s, puis s’arrête', async (_state, files) => {
    const doom = await startDoom(files);
    const [message] = only(doom.calls(), 'message');
    expect(message.text).toContain('doom1.wad est introuvable ou endommagé');
    expect(doom.send({ kind: 'answer', id: message.id })).toContainEqual({ name: 'quit' });
  });

  it('pose doom1.wad par son nom seulement, et le retire avec le jeu', () => {
    const path = putSetup('doom');
    const installation = prepareInstallation(path, parseProgram(programBytes('doom'))!, { folder: 'C:\\Program Files\\DOOM Shareware', hasDesktopIcon: false, hasStartMenu: false });
    installation.steps.forEach(({ run: copy }) => copy());
    const program = installation.finish();
    const fs = useFsStore.getState();
    const wad = 'C:\\Program Files\\DOOM Shareware\\doom1.wad';
    expect(fs.stat(wad)?.size).toBe(readFileSync(WAD).length);
    expect(isProgramData(fs.readFile(wad))).toBe(true);
    fs.writeFile('C:\\Program Files\\DOOM Shareware\\doomsav0.dsg', 'partie');
    uninstall(program);
    expect(useFsStore.getState().exists(wad)).toBe(false);
    expect(useFsStore.getState().exists('C:\\Program Files\\DOOM Shareware\\doomsav0.dsg')).toBe(true);
  });
});
