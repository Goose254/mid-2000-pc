import { describe, expect, it } from 'vitest';
import type { FsFileNode, FsFolderNode, PersistedFs } from '@/common/fs';
import { contentKey, detachContents } from '@/common/fs/diskStorage';
import { deletionOf, importOf, SettingChange, writeSettings } from '../changes';
import { CATALOG, countEntries, describeKey, LANGUAGE_KEY } from '../catalog';
import { inspectTree } from '../database';
import fr from '../i18n/fr.json';
import { buildTree, byteSize, itemsUnder, listDisk, listSettings, ownerOf, StoredItem } from '../inventory';
import { readTransfer, recordsOf, TransferRecord, writeTransfer } from '../transfer';

const memory = (values: Record<string, string>) => {
  const map = new Map(Object.entries(values));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
};

const STORED = {
  'mid-2000-pc-display-v1': '{"wallpaper":"été"}',
  'mid-2000-pc-contacts-v1': '{"contacts":[{"id":"a"},{"id":"b"}]}',
  'salon/mid-2000-pc-users-v1': '{"users":[{"id":"1","name":"Léa","avatar":"x"}]}',
  'pc-link-power': '{"power":"up"}',
  [LANGUAGE_KEY]: 'fr-FR',
};

const file = (name: string, content: string, dataUrl?: string): FsFileNode => ({
  id: name, name, type: 'file', content, size: content.length, createdAt: 1, modifiedAt: 1, ...(dataUrl && { dataUrl }),
});
const folder = (name: string, children: FsFolderNode['children']): FsFolderNode => ({ id: name, name, type: 'folder', createdAt: 1, modifiedAt: 1, children });

const PICTURE = `data:image/png;base64,${'A'.repeat(9000)}`;
const DISK: PersistedFs = {
  root: folder('C:', [file('Note.txt', 'bonjour'), folder('Images', [file('Photo.png', '', PICTURE)])]),
  trash: [{ id: 't', originalPath: 'C:\\Vieux.png', originalParent: 'C:\\', deletedAt: 2, node: file('Vieux.png', '', PICTURE) }],
  media: [],
  version: 8,
};
const stored = () => {
  const { tree, contents } = detachContents(DISK);
  return { tree, contents };
};
const inventory = (): StoredItem[] => [...listDisk('bureau', stored()), ...listSettings(memory(STORED))];

describe('inventaire', () => {
  it('donne un nom à chaque clé que le site écrit', () => {
    const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/__tests__/**', '!/src/apps/StorageManager/**'], { eager: true, query: '?raw', import: 'default' });
    const keys = Object.values(sources).flatMap((source) => source.match(/(?<=['"])(mid-2000-pc-[a-z0-9-]+-v\d+|(desktop|minesweeper)-[a-z-]+-v\d+)(?=['"])/g) ?? []);
    expect(keys.length).toBeGreaterThan(60);
    expect([...new Set(keys)].filter((key) => !(key in CATALOG))).toEqual([]);
  });

  it('a un texte pour chaque élément et chaque conséquence', () => {
    for (const { label, group, effect } of Object.values(CATALOG)) {
      expect([label, (fr.item as Record<string, string>)[label]]).toEqual([label, expect.any(String)]);
      expect(fr.group).toHaveProperty(group);
      expect(fr.effect).toHaveProperty(effect);
    }
  });

  it('ignore ce qui appartient à un autre site, sans lire sa valeur', () => {
    const storage = memory({ ...STORED, token: 'secret', 'salon/token': 'secret', constructor: 'x', [`salon/${LANGUAGE_KEY}`]: 'fr' });
    const read: string[] = [];
    const items = listSettings({ ...storage, length: storage.length, getItem: (key) => (read.push(key), storage.getItem(key)) });
    expect(items.map(({ key }) => key).sort()).toEqual(Object.keys(STORED).sort());
    expect(read.sort()).toEqual(Object.keys(STORED).sort());
  });

  it('rend chaque clé à son ordinateur', () => {
    expect(ownerOf('salon/mid-2000-pc-users-v1')).toMatchObject({ machine: 'salon', name: 'mid-2000-pc-users-v1' });
    expect(ownerOf('mid-2000-pc-users-v1')?.machine).toBe('bureau');
    expect(ownerOf(LANGUAGE_KEY)?.machine).toBeNull();
    expect(describeKey('mid-2000-pc-inconnu-v9')?.label).toBe('unknown');
    expect(describeKey('mid-2000-pc-restore-point-12')?.effect).toBe('point');
  });

  it('mesure les tailles en octets et compte les entrées', () => {
    expect(byteSize('été €')).toBe(9);
    const items = listSettings(memory(STORED));
    const contacts = items.find(({ name }) => name.includes('contacts'))!;
    expect([contacts.size, contacts.entries]).toEqual([36, 2]);
    expect(items.find(({ name }) => name.includes('display'))!.size).toBe(21);
    expect(countEntries({}, '4')).toBe(1);
    expect(countEntries({ counts: 'absent' }, '{"a":1,"b":2}')).toBe(2);
    expect(countEntries({}, 'pas du JSON')).toBe(1);
  });

  it('décrit le disque virtuel et les fichiers de chaque contenu', () => {
    const [tree, content] = listDisk('bureau', stored());
    expect(inspectTree(stored().tree)).toMatchObject({ files: 3, folders: 1, trash: 1, media: 0 });
    expect(tree).toMatchObject({ kind: 'tree', entries: 4 });
    expect(content).toMatchObject({ kind: 'content', key: contentKey(PICTURE), size: PICTURE.length, files: ['C:\\Images\\Photo.png', 'C:\\Vieux.png'] });
  });

  it('range tout dans l’arborescence, sans rien perdre', () => {
    const items = inventory();
    const root = buildTree(items);
    expect(itemsUnder(root).map(({ id }) => id).sort()).toEqual(items.map(({ id }) => id).sort());
    expect(root.children.map(({ id }) => id)).toEqual(['bureau', 'salon']);
  });
});

describe('export et import', () => {
  const exported = () => writeTransfer(recordsOf(inventory()));
  const forged = (items: unknown[]) => writeTransfer(items as TransferRecord[]);
  const errorOf = (text: string) => {
    const result = readTransfer(text);
    return 'error' in result ? result.error : null;
  };

  it('se relit à l’identique, sans les états passagers', () => {
    const result = readTransfer(exported());
    if ('error' in result) throw new Error(result.error);
    expect(result.records).toEqual(recordsOf(inventory()));
    const { settings, disks } = importOf(result.records);
    expect(settings.map(({ key }) => key)).not.toContain('pc-link-power');
    expect(settings).toContainEqual({ key: 'mid-2000-pc-display-v1', value: STORED['mid-2000-pc-display-v1'] });
    expect(disks).toEqual([{ machine: 'bureau', disk: DISK }]);
  });

  it('refuse un fichier étranger, coupé ou retouché', () => {
    expect(errorOf('bonjour')).toBe('unreadable');
    expect(errorOf(exported().slice(0, -20))).toBe('unreadable');
    expect(errorOf('{"a":1}')).toBe('foreign');
    expect(errorOf('[]')).toBe('foreign');
    expect(errorOf(exported().replace('"version": 1', '"version": 2'))).toBe('version');
    expect(errorOf(exported().replace('bonjour', 'bonsoir'))).toBe('damaged');
    expect(errorOf(exported().replace('"version": 1', '"version": 1, "ajout": true'))).toBe('damaged');
    expect(errorOf(forged([]))).toBe('empty');
  });

  it('refuse une clé étrangère, une valeur du mauvais type ou un doublon', () => {
    const setting = { kind: 'setting', key: 'mid-2000-pc-display-v1', value: '{}' };
    expect(errorOf(forged([setting]))).toBeNull();
    expect(errorOf(forged([{ ...setting, key: 'token' }]))).toBe('unknownItem');
    expect(errorOf(forged([{ ...setting, key: 'pc-link-shutdown' }]))).toBe('unknownItem');
    expect(errorOf(forged([{ ...setting, extra: 1 }]))).toBe('unknownItem');
    expect(errorOf(forged([{ kind: 'programme' }]))).toBe('unknownItem');
    expect(errorOf(forged([null]))).toBe('unknownItem');
    expect(errorOf(forged([{ ...setting, value: '[]' }]))).toBe('badValue');
    expect(errorOf(forged([{ ...setting, value: 'pas du JSON' }]))).toBe('badValue');
    expect(errorOf(forged([{ ...setting, key: LANGUAGE_KEY, value: '<b>' }]))).toBe('badValue');
    expect(errorOf(forged([setting, setting]))).toBe('duplicate');
  });

  it('refuse un disque illisible, ou à qui il manque un contenu', () => {
    const { tree, contents } = stored();
    const disk = { kind: 'disk', machine: 'bureau', tree, contents: Object.fromEntries(contents) };
    expect(errorOf(forged([disk]))).toBeNull();
    expect(errorOf(forged([{ ...disk, contents: {} }]))).toBe('badDisk');
    expect(errorOf(forged([{ ...disk, contents: { [contentKey(PICTURE)]: 'autre chose' } }]))).toBe('badDisk');
    expect(errorOf(forged([{ ...disk, tree: { root: null, trash: [] } }]))).toBe('badDisk');
    expect(errorOf(forged([{ ...disk, machine: 'cuisine' }]))).toBe('unknownItem');
  });
});

describe('suppression', () => {
  const POINTS = {
    'mid-2000-pc-restore-v1': '{"points":[{"id":1},{"id":2}],"lastId":2,"undo":{"pointId":1},"result":null}',
    'mid-2000-pc-restore-point-1': '{"settings":{}}',
    'mid-2000-pc-restore-point-2': '{"settings":{}}',
    'salon/mid-2000-pc-restore-point-1': '{"settings":{}}',
  };
  const settings = listSettings(memory(POINTS));
  const byKey = (changes: SettingChange[]) => Object.fromEntries(changes.map(({ key, value }) => [key, value]));

  it('retire de la liste un point de restauration supprimé', () => {
    const changes = byKey(deletionOf([settings[1]], settings).settings);
    expect(changes['mid-2000-pc-restore-point-1']).toBeNull();
    expect(JSON.parse(changes['mid-2000-pc-restore-v1']!)).toEqual({ points: [{ id: 2 }], lastId: 2, undo: null, result: null });
  });

  it('emporte les points avec leur liste, sur cet ordinateur seulement', () => {
    const changes = byKey(deletionOf([settings[0]], settings).settings);
    expect(changes).toEqual({ 'mid-2000-pc-restore-v1': null, 'mid-2000-pc-restore-point-1': null, 'mid-2000-pc-restore-point-2': null });
  });

  it('efface le disque entier plutôt que ses contenus un à un', () => {
    const disk = listDisk('bureau', stored());
    expect(deletionOf(disk, disk)).toEqual({ settings: [], disks: [{ machine: 'bureau', disk: null }], contents: [] });
    expect(deletionOf([disk[1]], disk).contents).toEqual([{ machine: 'bureau', keys: [contentKey(PICTURE)] }]);
  });

  it('remet tout en place si le navigateur manque de place', () => {
    const storage = memory({ a: '1', b: '2' });
    const full = {
      ...storage,
      setItem: (key: string, value: string) => {
        if (value === 'trop long') throw new Error('QuotaExceededError');
        storage.setItem(key, value);
      },
    };
    expect(writeSettings([{ key: 'a', value: null }, { key: 'b', value: '3' }, { key: 'c', value: 'trop long' }], full)).toBe(false);
    expect(Object.fromEntries(storage.map)).toEqual({ a: '1', b: '2' });
    expect(writeSettings([{ key: 'a', value: null }, { key: 'b', value: '3' }], full)).toBe(true);
    expect(Object.fromEntries(storage.map)).toEqual({ b: '3' });
  });
});
