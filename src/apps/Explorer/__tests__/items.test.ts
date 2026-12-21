import { beforeAll, describe, expect, it } from 'vitest';
import i18n from 'i18next';
import type { FsDirEntry } from '@/common/fs';
import fr from '../i18n/fr.json';
import { entryToItem, groupItems, sortItems } from '../items';

const entry = (name: string, size: number | null, modifiedAt = 0): FsDirEntry => ({
  name,
  path: `C:\\test\\${name}`,
  type: size === null ? 'folder' : 'file',
  size: size ?? 0,
  createdAt: 0,
  modifiedAt,
  readOnly: false,
  hidden: false,
});

const items = [entry('b10.txt', 5), entry('b2.txt', 50_000), entry('Zoo', null), entry('a.ini', 0), entry('Arbre', null)].map(
  entryToItem
);
const names = (key: 'name' | 'size', direction: 'asc' | 'desc') =>
  sortItems(items, key, direction).map((item) => item.name);

beforeAll(() => i18n.init({ lng: 'fr', resources: { fr: { Explorer: fr } }, defaultNS: 'common' }));

describe('sortItems', () => {
  it('garde les dossiers devant, dans les deux sens', () => {
    expect(names('name', 'asc')).toEqual(['Arbre', 'Zoo', 'a.ini', 'b2.txt', 'b10.txt']);
    expect(names('name', 'desc')).toEqual(['Zoo', 'Arbre', 'b10.txt', 'b2.txt', 'a.ini']);
  });

  it('trie par taille, puis par nom', () => {
    expect(names('size', 'asc')).toEqual(['Arbre', 'Zoo', 'a.ini', 'b10.txt', 'b2.txt']);
  });
});

describe('groupItems', () => {
  it('regroupe selon le critère de tri', () => {
    const groups = groupItems(sortItems(items, 'size', 'asc'), 'size');
    expect(groups.map((group) => [group.title, group.items.length])).toEqual([
      ['Dossiers', 2],
      ['Zéro', 1],
      ['Minuscule', 1],
      ['Petit', 1],
    ]);
    expect(groupItems(sortItems(items, 'name', 'asc'), 'name').map((group) => group.title)).toEqual(['A', 'Z', 'B']);
  });

  it('nomme les jours récents', () => {
    const now = Date.now();
    const dated = [entry('x', 1, now), entry('y', 1, now - 30 * 86_400_000)].map(entryToItem);
    expect(groupItems(dated, 'modifiedAt').map((group) => group.title)).toEqual(["Aujourd'hui", 'Plus ancien']);
  });
});
