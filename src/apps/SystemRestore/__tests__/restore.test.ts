import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FsFileNode, FsFolderNode, FsNode } from '@/common/fs';
import { FS_STORAGE_KEY, useFsStore } from '@/common/fs';
import { useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { applySnapshot, nextDay, RestorePoint, surplus, takeSnapshot } from '../restore';
import { applyPoint, createPoint, useRestoreStore } from '../restoreStore';

const file = (name: string, content = ''): FsFileNode => ({ id: name, name, type: 'file', content, size: content.length, createdAt: 0, modifiedAt: 0 });
const folder = (name: string, ...children: FsNode[]): FsFolderNode => ({ id: name, name, type: 'folder', createdAt: 0, modifiedAt: 0, children });
const names = (node: FsFolderNode): string[] => node.children.flatMap((child) => [child.name, ...(child.type === 'folder' ? names(child).map((name) => `${child.name}\\${name}`) : [])]);

const before = folder('C:', folder('WINDOWS', file('win.ini', 'avant'), file('jeu.exe')), folder('Mes documents', file('programme.exe')), file('note.txt'));

describe('instantané', () => {
  it('ne garde ni les documents ni le dossier personnel', () => {
    expect(names(takeSnapshot({}, before).files)).toEqual(['WINDOWS', 'WINDOWS\\win.ini', 'WINDOWS\\jeu.exe']);
  });

  it('laisse de côté les niveaux de jeu apportés par l’utilisateur', () => {
    const game = folder('C:', folder('DOOM', file('doom1.wad', 'builtin:doom1.wad/4196020'), { ...file('doom.wad'), dataUrl: 'data:application/octet-stream;base64,AAAA' }));
    expect(names(takeSnapshot({}, game).files)).toEqual(['DOOM', 'DOOM\\doom1.wad']);
  });

  it('ne garde que les réglages de Windows', () => {
    const stored = {
      'mid-2000-pc-display-v1': '1',
      'mid-2000-pc-web-options-v1': '2',
      'desktop-icon-positions-v1': '3',
      'mid-2000-pc-web-v1': 'x',
      'mid-2000-pc-fs-v1': 'x',
      'mid-2000-pc-restore-v1': 'x',
      'mid-2000-pc-restore-point-4': 'x',
      'mid-2000-pc-users-v1': 'x',
      'autre-site': 'x',
    };
    expect(Object.values(takeSnapshot(stored, before).settings)).toEqual(['1', '2', '3']);
  });
});

describe('restauration', () => {
  const snapshot = takeSnapshot({ 'mid-2000-pc-display-v1': 'bleu' }, before);

  it('remet les programmes et laisse les documents', () => {
    const now = folder(
      'C:',
      folder('WINDOWS', file('win.ini', 'après'), file('virus.exe'), file('memo.txt')),
      folder('Mes documents', file('roman.doc'), file('programme.exe')),
      folder('Nouveau', file('outil.exe')),
      folder('Photos', file('vacances.jpg'), file('visionneuse.exe'))
    );
    const { files } = applySnapshot(snapshot, {}, now);
    expect(names(files).sort()).toEqual(
      ['WINDOWS', 'WINDOWS\\win.ini', 'WINDOWS\\jeu.exe', 'WINDOWS\\memo.txt', 'Mes documents', 'Mes documents\\roman.doc', 'Mes documents\\programme.exe', 'Photos', 'Photos\\vacances.jpg'].sort()
    );
    const windows = files.children.find(({ name }) => name === 'WINDOWS') as FsFolderNode;
    expect(windows.children.find(({ name }) => name === 'win.ini')).toMatchObject({ content: 'avant' });
  });

  it('renomme un dossier de documents qui a pris la place d’un fichier', () => {
    const now = folder('C:', folder('WINDOWS', folder('jeu.exe', file('note.txt')), folder('jeu.exe (2)', file('b.txt'))));
    const { files, renamed } = applySnapshot(snapshot, {}, now);
    expect(renamed).toEqual([{ before: 'jeu.exe', after: 'jeu.exe (3)', folder: 'C:\\WINDOWS' }]);
    expect(names(files)).toContain('WINDOWS\\jeu.exe (3)\\note.txt');
  });

  it('retire les réglages apparus depuis', () => {
    const { settings, removed } = applySnapshot(snapshot, { 'mid-2000-pc-display-v1': 'vert', 'mid-2000-pc-sound-v1': '{}', 'mid-2000-pc-mail-v1': '[]' }, before);
    expect(settings).toEqual({ 'mid-2000-pc-display-v1': 'bleu' });
    expect(removed).toEqual(['mid-2000-pc-sound-v1']);
  });
});

describe('jours et quota', () => {
  const at = (day: number, id = day): RestorePoint => ({ id, time: new Date(2005, 5, day, 14).getTime(), kind: 'manual', name: 'x' });
  const midnight = (day: number) => new Date(2005, 5, day).getTime();
  const points = [at(3), at(9), at(12)];

  it('saute au jour à points voisin, et jusqu’à aujourd’hui', () => {
    expect(nextDay(midnight(9), -1, points, midnight(20))).toBe(midnight(3));
    expect(nextDay(midnight(12), 1, points, midnight(20))).toBe(midnight(20));
    expect(nextDay(midnight(3), -1, points, midnight(20))).toBe(midnight(3));
  });

  it('désigne les plus anciens', () => {
    expect(surplus(points, 1).map(({ id }) => id)).toEqual([3, 9]);
    expect(surplus(points, 5)).toEqual([]);
  });
});

/** Stockage du navigateur : ses clés sont ses propriétés, et il refuse au-delà de `quota` caractères. */
const fakeStorage = (quota: number): Storage => {
  const methods = {
    getItem: (key: string) => (Object.keys(storage).includes(key) ? storage[key] : null),
    setItem: (key: string, value: string) => {
      const others = Object.entries(storage).reduce((sum, [name, text]) => sum + (name === key ? 0 : text.length), 0);
      if (others + value.length > quota) throw new Error('QuotaExceededError');
      storage[key] = value;
    },
    removeItem: (key: string) => void delete storage[key],
  };
  const storage = Object.create(methods) as Record<string, string>;
  return storage as unknown as Storage;
};

describe('points dans le stockage', () => {
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    vi.stubGlobal('window', { localStorage: fakeStorage(5_000_000) });
    useRestoreStore.getState().change({ points: [], lastId: 0, undo: null, result: null });
    useSystemSettingsStore.setState((state) => ({ settings: { ...state.settings, restoreShare: 12 } }));
    useFsStore.getState().reset();
  });

  it('restaure puis annule', async () => {
    window.localStorage.setItem('mid-2000-pc-display-v1', '"bleu"');
    const point = createPoint('manual', 'Avant')!;
    window.localStorage.setItem('mid-2000-pc-display-v1', '"vert"');
    useFsStore.getState().writeFile('C:\\WINDOWS\\intrus.exe', '');
    useFsStore.getState().writeFile('C:\\Mes documents\\lettre.txt', 'chère');

    const safety = createPoint('restore', undefined, point.id)!;
    await applyPoint(point.id, { time: point.time, name: 'Avant' }, safety);
    expect(window.localStorage.getItem('mid-2000-pc-display-v1')).toBe('"bleu"');
    expect(window.localStorage.getItem(FS_STORAGE_KEY)).not.toContain('intrus.exe');
    expect(window.localStorage.getItem(FS_STORAGE_KEY)).toContain('lettre.txt');
    expect(useRestoreStore.getState().settings).toMatchObject({ undo: { pointId: safety.id }, result: { isUndo: false } });

    await applyPoint(safety.id, { time: point.time, name: 'Avant' }, null);
    expect(window.localStorage.getItem('mid-2000-pc-display-v1')).toBe('"vert"');
    expect(window.localStorage.getItem(FS_STORAGE_KEY)).toContain('intrus.exe');
    expect(useRestoreStore.getState().settings).toMatchObject({ undo: null, result: { isUndo: true } });
  });

  it('borne leur nombre sans effacer celui qu’on restaure', () => {
    useSystemSettingsStore.setState((state) => ({ settings: { ...state.settings, restoreShare: 2 } }));
    const first = createPoint('manual', '1')!;
    createPoint('manual', '2');
    createPoint('restore', undefined, first.id);
    const ids = useRestoreStore.getState().settings.points.map(({ id }) => id);
    expect(ids).toContain(first.id);
    expect(window.localStorage.getItem('mid-2000-pc-restore-point-1')).not.toBeNull();
  });

  it('sans point lisible, ne change rien et le signale', () => {
    applyPoint(99, { time: 0, name: 'x' }, null);
    expect(useRestoreStore.getState().settings.result).toMatchObject({ hasFailed: true });
  });

  it('efface les plus anciens quand le stockage est plein, puis renonce', () => {
    const size = JSON.stringify(takeSnapshot({}, useFsStore.getState().root)).length;
    vi.stubGlobal('window', { localStorage: fakeStorage(size * 2.5) });
    createPoint('manual', '1');
    createPoint('manual', '2');
    expect(createPoint('manual', '3')).not.toBeNull();
    expect(useRestoreStore.getState().settings.points.map(({ name }) => name)).toEqual(['2', '3']);
    vi.stubGlobal('window', { localStorage: fakeStorage(size / 2) });
    expect(createPoint('manual', '4')).toBeNull();
  });
});
