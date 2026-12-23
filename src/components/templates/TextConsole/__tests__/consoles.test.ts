import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import i18n from 'i18next';
import { bootDiskFiles } from '@/apps/Drives/bootDisk';
import { bootStep, systemFailure } from '@/common/boot/bootTarget';
import { setAdministratorPassword } from '@/common/boot/install';
import { useFsStore } from '@/common/fs';
import { serviceState } from '@/common/stores/servicesStore';
import { DosShell, shortNames } from '../dosShell';
import type { ConsoleProgram, ConsoleReply } from '../program';
import { RecoveryShell } from '../recoveryShell';

const fs = () => useFsStore.getState();
const text = (reply: ConsoleReply): string => reply.text ?? '';
const answer = (reply: ConsoleReply, typed: string): ConsoleReply => {
  if (!reply.ask) throw new Error('aucune question');
  return reply.ask.answer(typed);
};

beforeEach(async () => {
  const stored = new Map<string, string>();
  vi.stubGlobal('window', { localStorage: { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => void stored.set(key, value) } });
  await i18n.changeLanguage('fr');
  fs().reset();
});

afterEach(() => vi.unstubAllGlobals());

describe('MS-DOS', () => {
  let dos: ConsoleProgram;
  beforeEach(() => {
    fs().insertMedium('floppy-new');
    fs().formatDrive('A:', '', bootDiskFiles(0));
    dos = new DosShell();
  });

  it('raccourcit les noms à huit caractères', () => {
    const names = shortNames(['Mes documents', 'Mes documents 2', 'boot.ini', 'été.jpeg', 'WINDOWS']);
    expect([...names.values()].sort()).toEqual(['BOOT.INI', 'ETE~1.JPE', 'MESDOC~1', 'MESDOC~2', 'WINDOWS']);
  });

  it('parle anglais, à la racine de la disquette', () => {
    expect(text(dos.start())).toContain('Starting Windows Millennium');
    expect(dos.prompt).toBe('A:\\>');
    expect(text(dos.run('ver'))).toContain('[Version 4.90.3000]');
    expect(text(dos.run('win'))).toContain('Bad command or file name');
    const list = text(dos.run('dir'));
    expect(list).toContain('COMMAND  COM');
    expect(list).not.toContain('MSDOS');
    expect(text(dos.run('dir /a'))).toContain('MSDOS');
  });

  it('ne voit pas un disque NTFS, mais un disque FAT32', () => {
    expect(text(dos.run('c:'))).toContain('Invalid drive specification');
    expect(text(dos.run('dir d:'))).toContain('Invalid drive specification');
    fs().replaceRoot({ ...fs().root, fileSystem: 'FAT32' });
    dos.run('c:');
    dos.run('cd mesdoc~1');
    expect(dos.prompt).toBe('C:\\MESDOC~1>');
    dos.run('cd \\windows\\system32');
    dos.run('del hal.dll');
    expect(fs().exists('C:\\WINDOWS\\system32\\hal.dll')).toBe(false);
  });

  it('range des fichiers, et refuse ce qu’il doit refuser', () => {
    dos.run('md outils');
    expect(text(dos.run('copy *.com outils'))).toContain('3 file(s) copied');
    expect(text(dos.run('rd outils'))).toContain('Invalid path, not directory');
    dos.run('ren outils\\mode.com vieux.com');
    expect(fs().exists('A:\\OUTILS\\VIEUX.COM')).toBe(true);
    const question = dos.run('del outils');
    expect(question.ask?.question).toContain('Are you sure');
    answer(question, 'y');
    dos.run('rd outils');
    expect(fs().exists('A:\\OUTILS')).toBe(false);
    expect(text(dos.run('type rien.txt'))).toContain('File not found');
  });

  it('exécute AUTOEXEC.BAT, qui s’arrête sur PAUSE', () => {
    fs().writeFile('A:\\AUTOEXEC.BAT', '@echo off\r\necho Bonjour\r\npause\r\necho Au revoir\r\n');
    const reply = dos.start();
    expect(text(reply)).toContain('Bonjour');
    expect(text(reply)).not.toContain('Au revoir');
    expect(text(answer(reply, ''))).toContain('Au revoir');
  });

  it('dit que la disquette a été retirée', () => {
    fs().ejectDrive('A:');
    expect(text(dos.run('dir'))).toContain('Not ready reading drive A');
  });
});

describe('Console de récupération', () => {
  const open = (): RecoveryShell => {
    const shell = new RecoveryShell();
    answer(answer(shell.start(), '1'), '');
    return shell;
  };
  beforeEach(() => fs().insertMedium('cd-system'));

  it('demande l’installation puis le mot de passe Administrateur', () => {
    setAdministratorPassword('secret');
    const shell = new RecoveryShell();
    let reply = answer(shell.start(), '1');
    expect(reply.ask?.isSecret).toBe(true);
    reply = answer(reply, 'faux');
    expect(text(reply)).toContain('pas valide');
    answer(reply, 'secret');
    expect(shell.prompt).toBe('C:\\WINDOWS>');
  });

  it('remet hal.dll et NTLDR depuis le CD', () => {
    fs().deletePermanently('C:\\WINDOWS\\system32\\hal.dll');
    fs().deletePermanently('C:\\NTLDR');
    const shell = open();
    expect(text(shell.run('expand d:\\i386\\hal.dl_ c:\\windows\\system32'))).toContain('1 fichier(s) décompressé(s)');
    expect(text(shell.run('copy d:\\i386\\ntldr c:\\'))).toContain('1 fichier(s) copié(s)');
    expect(fs().stat('C:\\WINDOWS\\system32\\hal.dll')?.size).toBe(134400);
    const step = bootStep('HDD-0', fs());
    expect(step?.kind === 'windows' && systemFailure(fs().root, step.list.systems[0])).toBeNull();
  });

  it('demande avant de remplacer, et n’écrit pas sur un fichier en lecture seule', () => {
    const shell = open();
    const reply = shell.run('copy d:\\i386\\hal.dl_ system32\\hal.dll');
    expect(reply.ask?.question).toContain('Remplacer hal.dll');
    expect(text(answer(reply, 'n'))).toContain('0 fichier(s)');
    expect(text(shell.run('copy d:\\i386\\ntldr c:\\'))).toContain('Accès refusé');
    shell.run('attrib -r c:\\ntldr');
    expect(shell.run('copy d:\\i386\\ntldr c:\\').ask).toBeDefined();
  });

  it('n’ouvre pas les documents', () => {
    const shell = open();
    expect(text(shell.run('cd "c:\\Mes documents"'))).toContain('Accès refusé');
    expect(text(shell.run('dir "c:\\Mes documents"'))).toContain('Accès refusé');
    expect(text(shell.run('cd c:\\'))).toBe('');
    expect(shell.prompt).toBe('C:\\>');
  });

  it('reconstruit boot.ini', () => {
    fs().writeFile('C:\\boot.ini', 'abîmé');
    const shell = open();
    expect(text(shell.run('bootcfg /list'))).toContain('Aucune entrée');
    answer(answer(answer(shell.run('bootcfg /rebuild'), 'o'), 'Windows XP'), '/fastdetect');
    expect(text(shell.run('bootcfg /list'))).toContain('Windows XP');
    expect(bootStep('HDD-0', fs())).toMatchObject({ kind: 'windows', list: { isValid: true } });
  });

  it('change le démarrage d’un service et explique ses commandes', () => {
    const shell = open();
    expect(text(shell.run('disable spooler'))).toContain('SERVICE_AUTO_START');
    expect(serviceState('Spooler').startup).toBe('disabled');
    shell.run('enable spooler service_auto_start');
    expect(serviceState('Spooler').startup).toBe('auto');
    expect(text(shell.run('help'))).toContain('FIXBOOT');
    for (const name of text(shell.run('help')).match(/\b[A-Z]{2,}\b/g)!.filter((word) => word !== 'HELP')) {
      expect(text(shell.run(`help ${name}`)), name).not.toMatch(/recovery\.|pas reconnue/);
    }
    expect(text(shell.run('dégage'))).toContain('pas reconnue');
  });

  it('formate le disque dur', () => {
    const shell = open();
    answer(shell.run('format c: /fs:fat32'), 'o');
    expect(fs().root).toMatchObject({ fileSystem: 'FAT32', children: [] });
    expect(bootStep('HDD-0', fs())).toEqual({ kind: 'failure', failure: 'ntldrFat' });
  });
});
