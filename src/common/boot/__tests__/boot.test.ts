import { describe, expect, it } from 'vitest';
import { cloneNode, createFileNode, createInitialFs, findChild, FsFolderNode, FsMedium } from '@/common/fs';
import { bootDiskFiles } from '@/apps/Drives/bootDisk';
import { bootStep, missingProcess, parseBootIni, systemFailure } from '../bootTarget';
import { blankPartition, hasWindows, installedRoot, isWindowsKey, pendingSetup, repairedRoot } from '../install';

const fresh = () => createInitialFs();
const insert = (media: FsMedium[], id: string, root?: FsFolderNode): FsMedium[] =>
  media.map((medium) => (medium.id === id ? { ...medium, isInserted: true, ...(root && { root }) } : medium));
const folderAt = (root: FsFolderNode, ...names: string[]): FsFolderNode => names.reduce((folder, name) => findChild(folder, name) as FsFolderNode, root);
const without = (root: FsFolderNode, path: string): FsFolderNode => {
  const copy = cloneNode(root);
  const names = path.split('\\');
  const name = names.pop();
  const parent = folderAt(copy, ...names);
  parent.children = parent.children.filter((node) => node.name !== name);
  return copy;
};

describe('amorçage', () => {
  it('démarre un disque neuf, sans rien demander', () => {
    const { root, media } = fresh();
    expect(bootStep('Floppy', { root, media })).toBeNull();
    expect(bootStep('CD-ROM', { root, media })).toBeNull();
    const step = bootStep('HDD-0', { root, media });
    if (step?.kind !== 'windows') throw new Error('ne démarre pas');
    expect(step.list).toMatchObject({ isValid: true, index: 0, timeout: 30 });
    expect(step.list.systems[0].flags).toContain('/FASTDETECT');
    expect(systemFailure(root, step.list.systems[0])).toBeNull();
    expect(missingProcess(root)).toBeNull();
  });

  it('lit la disquette : système, ordinaire, ou jamais formatée', () => {
    const { root, media } = fresh();
    expect(bootStep('Floppy', { root, media: insert(media, 'floppy-homework') })).toEqual({ kind: 'failure', failure: 'ntldrFat' });
    expect(bootStep('Floppy', { root, media: insert(media, 'floppy-new') })).toBeNull();
    const system = { ...blankPartition(undefined), children: bootDiskFiles(1) };
    expect(bootStep('Floppy', { root, media: insert(media, 'floppy-new', system) })).toEqual({ kind: 'dos' });
  });

  it('ne démarre que sur le CD de Windows, sans attendre de touche si le disque est vide', () => {
    const { root, media } = fresh();
    expect(bootStep('CD-ROM', { root, media: insert(media, 'cd-music') })).toBeNull();
    expect(bootStep('CD-ROM', { root, media: insert(media, 'cd-system') })).toEqual({ kind: 'disc', asksKey: true });
    expect(bootStep('CD-ROM', { root: blankPartition('none'), media: insert(media, 'cd-system') })).toEqual({ kind: 'disc', asksKey: false });
    expect(bootStep('HDD-0', { root: blankPartition('none'), media })).toBeNull();
  });

  it('dit quel fichier manque', () => {
    const { root, media } = fresh();
    const failing = (path: string) => bootStep('HDD-0', { root: without(root, path), media });
    expect(failing('NTLDR')).toEqual({ kind: 'failure', failure: 'ntldrNtfs' });
    expect(failing('NTDETECT.COM')).toEqual({ kind: 'failure', failure: 'ntdetect' });
    expect(failing('boot.ini')).toMatchObject({ kind: 'windows', list: { isValid: false } });
    const [system] = parseBootIni('').systems;
    expect(systemFailure(without(root, 'WINDOWS\\system32\\hal.dll'), system)).toBe('hal');
    expect(systemFailure(without(root, 'WINDOWS\\system32\\ntoskrnl.exe'), system)).toBe('kernel');
    expect(systemFailure(without(root, 'WINDOWS\\system32\\config\\system'), system)).toBe('registry');
    expect(systemFailure(root, { ...system, partition: 2 })).toBe('hal');
    expect(missingProcess(without(root, 'WINDOWS\\system32\\winlogon.exe'))).toBe('winlogon.exe');
  });

  it('lit plusieurs systèmes dans boot.ini', () => {
    const disk = 'multi(0)disk(0)rdisk(0)partition';
    const list = parseBootIni(`[boot loader]\r\ntimeout=5\r\ndefault=${disk}(1)\\WINDOWS\r\n[operating systems]\r\n${disk}(2)\\WINNT="Windows 2000"\r\n${disk}(1)\\WINDOWS="Windows XP" /safeboot:minimal`);
    expect(list).toMatchObject({ index: 1, timeout: 5, isValid: true });
    expect(list.systems.map(({ name }) => name)).toEqual(['Windows 2000', 'Windows XP']);
  });
});

describe('installation', () => {
  it('remplit un disque formaté, puis attend la partie graphique', () => {
    const root = installedRoot(blankPartition('FAT32', 1000));
    expect(root).toMatchObject({ fileSystem: 'FAT32', capacity: 1000 });
    expect(hasWindows(root)).toBe(true);
    expect(pendingSetup(root)).toBe('fresh');
    expect(findChild(root, 'NTLDR')).toBeDefined();
  });

  it('garde les documents si l’on ne formate pas', () => {
    const { root } = fresh();
    folderAt(root, 'Mes documents').children.push(createFileNode('roman.txt', 'il était une fois', 1));
    folderAt(root, 'WINDOWS').children.push(createFileNode('virus.exe', '', 1));
    const installed = installedRoot(root);
    expect(findChild(folderAt(installed, 'Mes documents'), 'roman.txt')).toBeDefined();
    expect(findChild(folderAt(installed, 'WINDOWS'), 'virus.exe')).toBeUndefined();
  });

  it('oublie les réglages de Windows, pas le BIOS ni ce qui est en ligne', () => {
    expect(['display', 'users', 'mail', 'shareware'].map((name) => isWindowsKey(`mid-2000-pc-${name}-v1`))).toEqual([true, true, true, true]);
    expect(['cmos', 'fs', 'home-page', 'licences', 'tried'].map((name) => isWindowsKey(`mid-2000-pc-${name}-v1`))).toEqual([false, false, false, false, false]);
  });

  it('répare sans rien effacer', () => {
    const { root } = fresh();
    const broken = without(without(root, 'WINDOWS\\system32\\hal.dll'), 'NTLDR');
    folderAt(broken, 'WINDOWS').children.push(createFileNode('jeu.exe', '', 1));
    (findChild(broken, 'boot.ini') as { content: string }).content = 'n’importe quoi';
    const repaired = repairedRoot(broken);
    expect(findChild(folderAt(repaired, 'WINDOWS', 'system32'), 'hal.dll')).toBeDefined();
    expect(findChild(folderAt(repaired, 'WINDOWS'), 'jeu.exe')).toBeDefined();
    expect(pendingSetup(repaired)).toBe('repair');
    expect(bootStep('HDD-0', { root: repaired, media: [] })).toMatchObject({ kind: 'windows', list: { isValid: true } });
  });
});
