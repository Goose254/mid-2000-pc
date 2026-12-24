import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import '@/i18n';
import { useFsStore } from '@/common/fs';
import { isProgramData } from '../exe/data';
import { parseProgram } from '../exe/format';
import { prepareInstallation, uninstall } from '../setup/install';
import type { Call } from '../runtime/protocol';
import { fakeLevels, readLumps, SHAREWARE as WAD, writeWad } from './levels';
import { programBytes, putSetup, startProgram } from './programs';

type Doom = Awaited<ReturnType<typeof startProgram>>;

/** Lance Doom et lui donne ses fichiers ; ceux qui manquent sont introuvables. */
const startDoom = async (files: Record<string, string | Uint8Array> = { 'doom1.wad': new Uint8Array(readFileSync(WAD)) }): Promise<Doom> => {
  const doom = await startProgram('doom');
  answerReads(doom, doom.calls(), files);
  return doom;
};

/** Donne les fichiers demandés, et ceux que chaque réponse fait demander. */
const answerReads = (doom: Doom, calls: Call[], files: Record<string, string | Uint8Array>): void => {
  only(calls, 'readFile').forEach(({ id, path }) => {
    const data = files[path];
    answerReads(doom, doom.send({ kind: 'read', id, ...(data === undefined ? { b: 1 } : { data }) }), files);
  });
};

const choice = (levels: string) => `[DOOM]\r\nLevels=${levels}\r\nAdded=${levels};\r\n`;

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

  const importLevels = (doom: Doom, data: Uint8Array): Call[] => {
    run(doom, 100);
    const [asked] = only(doom.send({ kind: 'command', id: 8 }), 'importFile');
    expect(asked).toMatchObject({ extension: 'wad', most: 32 * 1024 * 1024 });
    expect(asked.text).toContain("n'est jamais envoyé sur Internet");
    return doom.send({ kind: 'imported', id: asked.id, b: 1, data });
  };

  it.each([
    ['doom', 'doom.wad', 'DOOM', ['Escape', 'Enter', 'ArrowDown', 'Enter', 'Enter']],
    ['ultimate', 'doom.wad', 'The Ultimate DOOM', ['Escape', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter']],
    ['doom2', 'doom2.wad', 'DOOM II', ['Escape', 'Enter', 'Enter']],
  ] as const)('ajoute les niveaux de %s, puis y joue une partie à part', async (game, file, title, keys) => {
    const levels = new Uint8Array(fakeLevels(game));
    const [written] = only(importLevels(await startDoom(), levels), 'writeFile');
    expect(written.path).toBe(file);
    expect(Buffer.from(written.data).equals(Buffer.from(levels))).toBe(true);

    const files = { [file]: levels, 'levels.ini': choice(file) };
    const doom = await startDoom(files);
    expect(only(doom.calls(), 'window').at(-1)?.title).toBe(title);
    run(doom, 300);
    keys.forEach((code) => tap(doom, code));
    run(doom, 1500);

    expect(only(doom.calls(), 'captureMouse').at(-1)).toMatchObject({ isOn: true });
    ['F2', 'Enter', 'KeyA'].forEach((code) => tap(doom, code, code === 'KeyA' ? 'a' : code));
    const [saved] = only(tap(doom, 'Enter'), 'writeFile');
    expect(saved.path).toBe(game === 'doom2' ? 'doom2sv0.dsg' : 'doom1sv0.dsg');
    expect(doom.messages.some(({ type }) => type === 'crash')).toBe(false);

    const again = await startDoom({ ...files, [saved.path]: saved.data });
    run(again, 300);
    tap(again, 'F3');
    tap(again, 'Enter');
    run(again, 500);
    expect(only(again.calls(), 'captureMouse').at(-1)).toMatchObject({ isOn: true });
    expect(again.messages.some(({ type }) => type === 'crash')).toBe(false);
  }, 30_000);

  it('redémarre sur les niveaux une fois copiés, ou dit que la place manque', async () => {
    const levels = new Uint8Array(fakeLevels('doom'));
    const doom = await startDoom();
    const [{ id }] = only(importLevels(doom, levels), 'writeFile');
    expect(only(doom.send({ kind: 'written', id, b: 3 }), 'message')[0].text).toContain('pas assez de place');
    doom.send({ kind: 'answer', id: 2 });

    const [again] = only(importLevels(doom, levels), 'writeFile');
    const calls = doom.send({ kind: 'written', id: again.id });
    const [saved] = only(calls, 'writeFile');
    expect([saved.path, new TextDecoder().decode(saved.data)]).toEqual(['levels.ini', choice('doom.wad')]);
    expect(calls.at(-1)).toEqual({ name: 'restart' });
  }, 20_000);

  it('retire les niveaux et revient au shareware', async () => {
    const doom = await startDoom({ 'doom.wad': new Uint8Array(fakeLevels('doom')), 'levels.ini': choice('doom.wad') });
    const [asked] = only(doom.send({ kind: 'command', id: 9 }), 'message');
    expect(asked.text).toContain('doom.wad sera supprimé de ce navigateur');
    const calls = doom.send({ kind: 'answer', id: asked.id, b: 2 });
    expect(only(calls, 'deleteFile').map(({ path }) => path)).toEqual(['doom.wad', 'levels.ini']);
    expect(calls.at(-1)).toEqual({ name: 'restart' });
  });

  it('change de niveaux sans en retirer', async () => {
    const doom = await startDoom({ 'doom.wad': new Uint8Array(fakeLevels('doom')), 'levels.ini': choice('doom.wad') });
    const [asked] = only(doom.send({ kind: 'command', id: 10 }), 'message');
    const calls = doom.send({ kind: 'answer', id: asked.id, b: 2 });
    expect(new TextDecoder().decode(only(calls, 'writeFile')[0].data)).toBe('[DOOM]\r\nLevels=doom1.wad\r\nAdded=doom.wad;\r\n');
    expect(only(calls, 'deleteFile')).toEqual([]);
  });

  it('reprend le shareware quand les niveaux ajoutés ont disparu', async () => {
    const doom = await startDoom({ 'levels.ini': choice('doom2.wad') });
    const [message] = only(doom.calls(), 'message');
    expect(message.text).toContain('doom2.wad est introuvable ou endommagé');
    answerReads(doom, doom.send({ kind: 'answer', id: message.id }), { 'doom1.wad': new Uint8Array(readFileSync(WAD)) });
    expect(only(run(doom, 300), 'frame').length).toBeGreaterThan(0);
    expect(only(doom.calls(), 'window').at(-1)?.title).toBe('DOOM Shareware');
  });

  it('refuse un fichier qui ne convient pas, et dit pourquoi', async () => {
    const doom = await startDoom();
    const full = fakeLevels('doom');
    const change = (edit: (wad: Buffer) => void) => {
      const wad = Buffer.from(full);
      edit(wad);
      return wad;
    };
    const entry = full.readInt32LE(8);
    const cases: [string, Buffer][] = [
      ["Ce n'est pas un fichier de niveaux", Buffer.from('bonjour tout le monde')],
      ["Ce n'est pas un fichier de niveaux", Buffer.alloc(0)],
      ["Ce n'est pas un fichier de niveaux", writeWad([{ name: 'AUTRE', data: Buffer.from('jeu') }])],
      ['ne contient pas le jeu', writeWad([], 'PWAD')],
      ['incomplet ou endommagé', full.subarray(0, full.length / 2)],
      ['incomplet ou endommagé', change((wad) => wad.writeInt32LE(0x7fffffff, 4))],
      ['incomplet ou endommagé', change((wad) => wad.writeInt32LE(-1, 8))],
      ['incomplet ou endommagé', change((wad) => wad.writeInt32LE(0x7ffffff0, entry + 4))],
      ['version trop ancienne', writeWad(readLumps(full).map((lump) => (lump.name === 'DEMO1' ? { ...lump, data: Buffer.from([2]) } : lump)))],
      ['déjà fournis avec le jeu', readFileSync(WAD)],
    ];
    for (const [reason, data] of cases) {
      const calls = importLevels(doom, new Uint8Array(data));
      expect(only(calls, 'writeFile')).toEqual([]);
      const [message] = only(calls, 'message');
      expect(message.text).toContain(reason);
      doom.send({ kind: 'answer', id: message.id });
    }
    const [asked] = only(doom.send({ kind: 'command', id: 8 }), 'importFile');
    expect(only(doom.send({ kind: 'imported', id: asked.id, b: 2 }), 'message')[0].text).toContain('trop gros');
  }, 20_000);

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
