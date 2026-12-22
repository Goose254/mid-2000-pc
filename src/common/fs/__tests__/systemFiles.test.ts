import { beforeEach, describe, expect, it } from 'vitest';
import { useFsStore } from '../fsStore';
import { createInitialFs, upgradeFs } from '../persistence';

const PICTURES = 'C:\\Mes documents\\Mes images';

beforeEach(() => useFsStore.getState().reset());

describe('fichiers de Windows', () => {
  it('sont présents, boot.ini restant caché', () => {
    const { exists, stat } = useFsStore.getState();
    expect(exists('C:\\WINDOWS\\system32\\calc.exe')).toBe(true);
    expect(stat('C:\\boot.ini')?.hidden).toBe(true);
  });

  it('comprennent des exemples d\'images', () => {
    expect(useFsStore.getState().readDir(PICTURES).some(({ name }) => name.endsWith('.jpg'))).toBe(true);
  });

  it('reviennent sur un disque d\'une ancienne version, sans toucher au reste', () => {
    const old = createInitialFs();
    delete (old as Partial<typeof old>).version;
    old.root.children = old.root.children.filter(({ name }) => name !== 'boot.ini');
    old.root.children.push({ id: 'mien', type: 'file', name: 'notes.txt', content: 'à moi', size: 5, createdAt: 1, modifiedAt: 1 });
    const names = upgradeFs(old).root.children.map(({ name }) => name);
    expect(names).toContain('boot.ini');
    expect(names).toContain('notes.txt');
    expect(names.filter((name) => name === 'WINDOWS')).toHaveLength(1);
  });

  it('remplacent les images dessinées des premières versions, sauf celles qu\'on a changées', () => {
    const old = { ...createInitialFs(), version: 4 };
    const documents = old.root.children.find(({ name }) => name === 'Mes documents');
    const pictures = documents?.type === 'folder' ? documents.children.find(({ name }) => name === 'Mes images') : undefined;
    if (pictures?.type !== 'folder') throw new Error('Mes images est absent');
    const image = (name: string, content: string) => ({ id: name, type: 'file' as const, name, content, size: 5, createdAt: 1, modifiedAt: 1 });
    pictures.children = [image('Lagon.jpg', 'builtin:lagoon'), image('Crépuscule.jpg', 'data:image/png;base64,AAAA')];
    upgradeFs(old);
    const names = pictures.children.map(({ name }) => name);
    expect(names).not.toContain('Lagon.jpg');
    expect(names).toContain('Crépuscule.jpg');
    expect(names).toContain('Collines.jpg');
  });

  it('ne rendent pas une image d\'exemple supprimée', () => {
    const fs = useFsStore.getState();
    const [picture] = fs.readDir(PICTURES);
    fs.remove(picture.path);
    const { root, trash } = useFsStore.getState();
    upgradeFs({ ...createInitialFs(), root, trash });
    expect(useFsStore.getState().exists(picture.path)).toBe(false);
  });
});
