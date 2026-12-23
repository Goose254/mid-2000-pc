import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { attachContents, contentKey, detachContents } from '../diskStorage';
import { useDiskSpaceStore } from '../../stores/diskSpaceStore';
import { createFileNode } from '../tree';
import {
  createInitialFs,
  deserializeFs,
  FS_STORAGE_KEY,
  loadFs,
  saveFs,
  serializeFs,
} from '../persistence';

describe('sérialisation / désérialisation', () => {
  it('round-trip : sérialiser puis désérialiser conserve la structure', () => {
    const state = createInitialFs();
    const back = deserializeFs(serializeFs(state));
    expect(back).not.toBeNull();
    expect(back?.root.name).toBe('C:');
    expect(back?.root.children.length).toBe(state.root.children.length);
    expect(back?.trash).toEqual([]);
  });

  it('rejette une forme invalide ou un JSON illisible', () => {
    expect(deserializeFs('null')).toBeNull();
    expect(deserializeFs('pas du json')).toBeNull();
    expect(deserializeFs('{"root":{"type":"file"},"trash":[]}')).toBeNull();
    expect(deserializeFs('{"root":{}}')).toBeNull();
  });
});

describe('persistance localStorage', () => {
  /** Implémentation minimale et en mémoire de l'API Storage. */
  class MemoryStorage {
    private store = new Map<string, string>();
    getItem(key: string): string | null {
      return this.store.has(key) ? (this.store.get(key) as string) : null;
    }
    setItem(key: string, value: string): void {
      this.store.set(key, value);
    }
    removeItem(key: string): void {
      this.store.delete(key);
    }
    clear(): void {
      this.store.clear();
    }
  }

  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sauvegarde puis recharge l\'état', () => {
    const state = createInitialFs();
    saveFs(state);
    const loaded = loadFs();
    expect(loaded.root.name).toBe('C:');
    expect(loaded.root.children.length).toBe(state.root.children.length);
  });

  it('retombe sur le seed quand le stockage est vide', () => {
    const loaded = loadFs();
    expect(loaded.root.type).toBe('folder');
    expect(loaded.trash).toEqual([]);
  });

  it('ignore un contenu corrompu et renvoie le seed', () => {
    storage.setItem(FS_STORAGE_KEY, '{ ceci n\'est pas du json');
    const loaded = loadFs();
    expect(loaded.root.type).toBe('folder');
  });

  it('garde la version : un exemple supprimé ne revient pas', () => {
    const { root, trash, media } = createInitialFs();
    const documents = root.children.find(({ name }) => name === 'Mes documents');
    const music = documents?.type === 'folder' ? documents.children.find(({ name }) => name === 'Ma musique') : undefined;
    if (music?.type !== 'folder') throw new Error('dossier absent');
    music.children = [];
    saveFs({ root, trash, media });
    expect(JSON.stringify(loadFs().root)).not.toContain('Gymnopédie');
  });

  it('signale un stockage plein, puis son retour à la normale', () => {
    const write = storage.setItem.bind(storage);
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    saveFs(createInitialFs());
    expect(useDiskSpaceStore.getState().isFull).toBe(true);
    storage.setItem = write;
    saveFs(createInitialFs());
    expect(useDiskSpaceStore.getState().isFull).toBe(false);
  });
});

describe('longs contenus', () => {
  const long = 'x'.repeat(20_000);

  it('sortent de l’arbre et y reviennent, Corbeille et disques compris', () => {
    const disk = createInitialFs();
    const picture = { ...createFileNode('photo.png', '', 1), dataUrl: `data:${long}` };
    disk.root.children.push(picture, createFileNode('roman.txt', long, 1), createFileNode('mot.txt', 'court', 1));
    disk.trash.push({ id: 't', node: { ...picture, id: 'copie' }, originalPath: 'C:\\photo.png', originalParent: 'C:\\', deletedAt: 1 });
    const { tree, contents } = detachContents(disk);
    // La copie jetée partage le contenu de l'original.
    expect(contents.size).toBe(2);
    expect(JSON.stringify(tree)).not.toContain(long);
    expect(JSON.parse(JSON.stringify(attachContents(tree, contents)))).toEqual(JSON.parse(JSON.stringify(disk)));
  });

  it('ont une empreinte par contenu', () => {
    expect(contentKey(long)).toBe(contentKey('x'.repeat(20_000)));
    expect(contentKey(long)).not.toBe(contentKey(`${long.slice(1)}y`));
  });
});
