import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { FsError } from '../errors';
import { useFsStore } from '../fsStore';
import { FLOPPY_BYTES, isRemovable, isValidLabel, mediumIn, pendingFiles } from '../media';
import { compressFiles, conflictsIn, transferFiles } from '../operations';

const fs = () => useFsStore.getState();
const codeOf = (action: () => unknown): string | null => {
  try {
    action();
    return null;
  } catch (error) {
    return error instanceof FsError ? error.code : 'autre';
  }
};

beforeEach(async () => {
  await i18n.changeLanguage('fr');
  fs().reset();
  fs().mkdir('C:\\essai');
  fs().writeFile('C:\\essai\\un.txt', 'premier');
});

describe('lecteurs amovibles', () => {
  it('refusent la lecture sans disque, puis sans formatage', () => {
    expect(codeOf(() => fs().readDir('A:\\'))).toBe('ENOTREADY');
    fs().insertMedium('floppy-new');
    expect(codeOf(() => fs().readDir('A:\\'))).toBe('EUNFORMATTED');
    fs().formatDrive('A:', 'DEVOIRS');
    expect(fs().readDir('A:\\')).toEqual([]);
    expect(mediumIn(fs().media, 'A:')?.root?.label).toBe('DEVOIRS');
  });

  it('gardent le contenu d’un disque éjecté', () => {
    fs().insertMedium('usb-key');
    fs().writeFile('E:\\note.txt', 'gardée');
    fs().ejectDrive('E:');
    expect(fs().exists('E:\\note.txt')).toBe(false);
    fs().insertMedium('usb-key');
    expect(fs().readFile('E:\\note.txt')).toBe('gardée');
  });

  it('ne tiennent qu’un disque à la fois', () => {
    fs().insertMedium('cd-system');
    fs().insertMedium('cd-music');
    expect(fs().media.filter(({ isInserted }) => isInserted).map(({ id }) => id)).toEqual(['cd-music']);
  });

  it('refusent d’écrire sur un CD pressé et ce qui ne tient pas sur une disquette', () => {
    fs().insertMedium('cd-system');
    expect(codeOf(() => fs().writeFile('D:\\x.txt', ''))).toBe('EREADONLYDISK');
    fs().insertMedium('floppy-new');
    fs().formatDrive('A:');
    expect(codeOf(() => fs().writeFile('A:\\gros.txt', 'x'.repeat(FLOPPY_BYTES + 1)))).toBe('ENOSPC');
    expect(fs().readDir('A:\\')).toEqual([]);
  });

  it('suppriment sans passer par la Corbeille', () => {
    fs().insertMedium('usb-key');
    fs().writeFile('E:\\note.txt', '');
    const before = fs().trash.length;
    fs().remove('E:\\note.txt');
    expect(fs().trash).toHaveLength(before);
    expect(isRemovable('E:\\')).toBe(true);
    expect(isRemovable('C:\\')).toBe(false);
  });

  it('vérifient le nom de volume', () => {
    expect(isValidLabel('MES DEVOIRS', 'floppy')).toBe(true);
    expect(isValidLabel('MES DEVOIRS 2', 'floppy')).toBe(false);
    expect(isValidLabel('a/b', 'disk')).toBe(false);
  });
});

describe('gravure', () => {
  it('attend les fichiers sur le CD, puis les grave', () => {
    fs().insertMedium('cd-r');
    expect(transferFiles(['C:\\essai\\un.txt'], 'D:\\', 'copy')).toBeNull();
    expect(pendingFiles(mediumIn(fs().media, 'D:'))).toHaveLength(1);
    fs().burnDisc('Photos');
    const disc = mediumIn(fs().media, 'D:');
    expect(pendingFiles(disc)).toHaveLength(0);
    expect(disc?.root?.label).toBe('Photos');
    expect(codeOf(() => fs().deletePermanently('D:\\un.txt'))).toBe('EREADONLYDISK');
  });

  it('efface les fichiers en attente sans toucher à ceux du disque dur', () => {
    fs().insertMedium('cd-r');
    transferFiles(['C:\\essai\\un.txt'], 'D:\\', 'copy');
    fs().discardPending();
    expect(fs().readDir('D:\\')).toEqual([]);
    expect(fs().exists('C:\\essai\\un.txt')).toBe(true);
  });
});

describe('remplacement et dossiers compressés', () => {
  it('trouve les noms déjà pris et ne remplace que ceux-là', () => {
    fs().mkdir('C:\\autre');
    fs().writeFile('C:\\autre\\un.txt', 'ancien');
    expect(conflictsIn(['C:\\essai\\un.txt'], 'C:\\autre')).toEqual(['C:\\essai\\un.txt']);
    expect(transferFiles(['C:\\essai\\un.txt'], 'C:\\autre', 'move', ['C:\\essai\\un.txt'])).toBeNull();
    expect(fs().readFile('C:\\autre\\un.txt')).toBe('premier');
    expect(fs().exists('C:\\essai\\un.txt')).toBe(false);
  });

  it('mélange deux dossiers du même nom', () => {
    fs().mkdir('C:\\autre\\essai', { recursive: true });
    fs().writeFile('C:\\autre\\essai\\deux.txt', 'gardé');
    expect(transferFiles(['C:\\essai'], 'C:\\autre', 'move', ['C:\\essai'])).toBeNull();
    expect(fs().readDir('C:\\autre\\essai').map(({ name }) => name)).toEqual(['deux.txt', 'un.txt']);
    expect(fs().exists('C:\\essai')).toBe(false);
  });

  it('compresse à côté de l’original, sans écraser une archive', () => {
    expect(compressFiles(['C:\\essai\\un.txt'])).toBe('C:\\essai\\un.zip');
    expect(compressFiles(['C:\\essai\\un.txt'])).toBe('C:\\essai\\un (2).zip');
    expect(fs().readFile('C:\\essai\\un.zip\\un.txt')).toBe('premier');
  });
});

describe('apparence d’un dossier', () => {
  it('donne son modèle aux sous-dossiers, pas son image', () => {
    fs().mkdir('C:\\essai\\sous');
    fs().setFolderLook('C:\\essai', { template: 'pictures', picture: 'C:\\x.bmp' }, true);
    const child = fs().node('C:\\essai\\sous');
    expect(child?.type === 'folder' && child.look).toEqual({ template: 'pictures' });
  });
});
