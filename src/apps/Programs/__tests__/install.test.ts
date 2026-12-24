import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import { FsError, lockFile, useFsStore } from '@/common/fs';
import { programForExtension, useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { programAt } from '../exe/programFile';
import { findInstalled, InstallOptions, isRunning, prepareInstallation, uninstall } from '../setup/install';
import { programDownload } from '../downloads';
import { putSetup } from './programs';

const fs = () => useFsStore.getState();
const EVERYTHING: InstallOptions = { folder: 'C:\\Program Files\\Rondépi', hasDesktopIcon: true, hasStartMenu: true };

const install = (options = EVERYTHING) => {
  const path = putSetup('rondepi');
  const installation = prepareInstallation(path, programAt(path)!, options);
  installation.steps.forEach(({ run }) => run());
  return installation.finish();
};

/** Tous les chemins du disque. */
const paths = (folder = 'C:\\'): string[] => fs().readDir(folder).flatMap(({ path, type }) => (type === 'folder' ? [path, ...paths(path)] : [path]));

beforeEach(() => {
  fs().reset();
  useInstalledProgramsStore.getState().change({ programs: [] });
});

describe('installation', () => {
  it('pose le programme, sans la partie installation, et l’inscrit', () => {
    const program = install();
    expect(programAt(program.exe)).toMatchObject({ kind: 'program', about: { id: 'rondepi' } });
    expect(programAt(program.uninstaller)).toMatchObject({ kind: 'uninstaller' });
    expect(program.files.filter((path) => path.endsWith('.lnk'))).toHaveLength(4);
    expect(program.files.every((path) => fs().exists(path))).toBe(true);
    expect(useInstalledProgramsStore.getState().settings.programs).toEqual([program]);
    expect(programForExtension('rde')?.exe).toBe(program.exe);
  });

  it('ne crée pas les raccourcis refusés', () => {
    const { files } = install({ ...EVERYTHING, hasDesktopIcon: false, hasStartMenu: false });
    expect(files.some((path) => path.endsWith('.lnk'))).toBe(false);
  });

  it('annulée en route, ne laisse rien', () => {
    const path = putSetup('rondepi');
    const before = paths();
    const installation = prepareInstallation(path, programAt(path)!, { ...EVERYTHING, folder: 'C:\\Jeux\\Champs\\Rondépi' });
    installation.steps.slice(0, 5).forEach(({ run }) => run());
    expect(paths().length).toBeGreaterThan(before.length);
    installation.rollBack();
    expect(paths()).toEqual(before);
  });
});

describe('désinstallation', () => {
  it('rend le disque comme avant, réglages compris', () => {
    putSetup('rondepi');
    const before = paths();
    const program = install();
    fs().writeFile('C:\\Program Files\\Rondépi\\rondepi.ini', '[Rondépi]');
    expect(findInstalled(programAt(program.uninstaller)!, program.uninstaller)).toBe(program);
    expect(uninstall(program)).toBe(true);
    expect(paths()).toEqual(before);
    expect(useInstalledProgramsStore.getState().settings.programs).toEqual([]);
  });

  it('garde les documents rangés dans le dossier du programme', () => {
    const program = install();
    fs().writeFile('C:\\Program Files\\Rondépi\\mon champ.rde', 'RONDEPI 1');
    expect(uninstall(program)).toBe(false);
    expect(fs().exists('C:\\Program Files\\Rondépi\\mon champ.rde')).toBe(true);
    expect(fs().exists(program.exe)).toBe(false);
  });

  it('réinstallé par-dessus, se retire encore en entier', () => {
    putSetup('rondepi');
    const before = paths();
    install();
    uninstall(install({ ...EVERYTHING, hasDesktopIcon: false }));
    expect(paths()).toEqual(before);
  });
});

describe('fichier en cours d’utilisation', () => {
  it('un programme lancé ne se supprime pas, mais se renomme', () => {
    const program = install();
    const release = lockFile(fs().node(program.exe)!.id);
    expect(isRunning(program)).toBe(true);
    expect(() => fs().deletePermanently(program.exe)).toThrow(FsError);
    expect(() => fs().writeFile(program.exe, 'x')).toThrow(FsError);
    expect(() => fs().deletePermanently(program.folder)).toThrow(FsError);
    fs().rename(program.exe, 'autre.exe');
    expect(() => fs().deletePermanently('C:\\Program Files\\Rondépi\\autre.exe')).toThrow(FsError);
    release();
    fs().deletePermanently('C:\\Program Files\\Rondépi\\autre.exe');
    expect(fs().exists(program.exe)).toBe(false);
  });
});

describe('fichiers .exe du disque', () => {
  it('distingue un programme de Windows, un vrai programme et un fichier abîmé', () => {
    const { exe } = install();
    expect(programAt('C:\\WINDOWS\\notepad.exe')).toBeUndefined();
    expect(programAt('C:\\WINDOWS\\win.ini')).toBeUndefined();
    fs().copy(exe, 'C:\\');
    expect(programAt('C:\\rondepi.exe')).toMatchObject({ kind: 'program' });
    // Ouvert puis enregistré dans le Bloc-notes.
    fs().writeFile('C:\\rondepi.exe', fs().readFile('C:\\rondepi.exe'));
    expect(programAt('C:\\rondepi.exe')).toBeNull();
  });
});

describe('téléchargement', () => {
  it('ne propose que les programmes du site', () => {
    expect(programDownload('www.essayez-moi.pc', '/fichiers/rondepi21.exe')).toMatchObject({ name: 'rondepi21.exe', host: 'www.essayez-moi.pc' });
    expect(programDownload('www.telecharge.pc', '/fichiers/rondepi21.exe')).toBeUndefined();
    expect(programDownload('www.essayez-moi.pc', '/fichiers/autre.exe')).toBeUndefined();
  });
});
