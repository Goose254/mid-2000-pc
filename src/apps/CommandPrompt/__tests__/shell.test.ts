import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { useFsStore } from '@/common/fs';
import { usePortsStore } from '@/common/stores/portsStore';
import { useShellStore } from '@/common/stores/shellStore';
import { resolvePath, splitArguments, wildcard } from '../shellPaths';
import { Shell } from '../shell';

const fs = () => useFsStore.getState();
let shell: Shell;
const run = (line: string) => shell.run(line).text ?? '';

beforeEach(async () => {
  await i18n.changeLanguage('fr');
  fs().reset();
  shell = new Shell();
  shell.run('cd \\');
  shell.run('md essai');
  shell.run('cd essai');
  fs().writeFile('C:\\essai\\un.txt', 'première\r\nseconde');
  fs().writeFile('C:\\essai\\deux.txt', 'autre');
});

describe('chemins', () => {
  it('se résolvent depuis le dossier courant, sans dépasser la racine', () => {
    expect(resolvePath('C:\\WINDOWS', '..\\essai\\.')).toBe('C:\\essai');
    expect(resolvePath('C:\\WINDOWS', '..\\..\\..')).toBe('C:\\');
    expect(resolvePath('C:\\WINDOWS', '\\Program Files')).toBe('C:\\Program Files');
    expect(resolvePath('C:\\', 'B:\\x')).toBeNull();
    expect(resolvePath('C:\\essai', 'A:un.txt')).toBe('A:\\un.txt');
  });

  it('acceptent guillemets et jokers', () => {
    expect(splitArguments('"Mes documents" /w a.txt')).toEqual(['Mes documents', '/w', 'a.txt']);
    expect(wildcard('*.txt').test('NOTE.TXT')).toBe(true);
    expect(wildcard('*.*').test('sans-extension')).toBe(true);
    expect(wildcard('a?.txt').test('abc.txt')).toBe(false);
  });
});

describe('commandes', () => {
  it('change de dossier et l\'affiche dans l\'invite', () => {
    shell.run('cd..');
    expect(shell.prompt).toBe('C:\\>');
    shell.run('cd \\windows');
    expect(shell.prompt).toBe('C:\\WINDOWS>');
    shell.run('cd "\\Mes documents"');
    expect(shell.prompt).toBe('C:\\Mes documents>');
    expect(run('cd nulle-part')).toContain('introuvable');
  });

  it('liste un dossier, compte ses fichiers et tait les fichiers cachés', () => {
    expect(run('dir')).toMatch(/2 fichier\(s\)\s+23 octets/);
    expect(run('dir/b *.txt')).toBe('deux.txt\nun.txt');
    shell.run('attrib +h un.txt');
    expect(run('dir /b')).toBe('deux.txt');
    expect(run('dir /b /a')).toContain('un.txt');
    expect(shell.run('dir rien.txt').failed).toBe(true);
  });

  it('copie, renomme, déplace et supprime', () => {
    expect(run('copy un.txt trois.txt')).toContain('1 fichier(s)');
    shell.run('ren *.txt *.bak');
    expect(run('dir /b')).toBe('deux.bak\ntrois.bak\nun.bak');
    shell.run('md sous');
    shell.run('move *.bak sous');
    expect(run('dir /b sous')).toBe('deux.bak\ntrois.bak\nun.bak');
    expect(run('rd sous')).toContain('n\'est pas vide');
    shell.run('del sous\\un.bak');
    expect(fs().exists('C:\\essai\\sous\\un.bak')).toBe(false);
  });

  it('demande confirmation avant de tout supprimer', () => {
    const { ask } = shell.run('del *.*');
    ask!.answer('n');
    expect(run('dir /b')).toContain('un.txt');
    ask!.answer('o');
    expect(shell.run('dir /b').failed).toBe(true);
  });

  it('respecte la lecture seule', () => {
    shell.run('attrib +r un.txt');
    expect(run('del un.txt')).toContain('Accès refusé');
    expect(run('echo x > un.txt')).toContain('Accès refusé');
    expect(run('type un.txt')).toBe('première\nseconde');
  });

  it('enchaîne et redirige', () => {
    shell.run('echo bonjour> note.txt & echo encore>> note.txt');
    expect(run('type note.txt')).toBe('bonjour\nencore\n');
    expect(run('type absent.txt && echo jamais')).not.toContain('jamais');
    expect(run('echo "a & b"')).toBe('"a & b"');
  });

  it('remplace les variables et exécute un fichier de commandes', () => {
    shell.run('set nom=Bliss');
    expect(run('echo %nom% %windir%')).toBe('Bliss C:\\WINDOWS');
    fs().writeFile('C:\\essai\\salut.bat', '@echo off\r\necho Bonjour %1\r\nmd créé');
    expect(run('salut Ana')).toBe('Bonjour Ana');
    expect(fs().exists('C:\\essai\\créé')).toBe(true);
  });

  it('reprend un fichier de commandes après pause', () => {
    fs().writeFile('C:\\essai\\attente.bat', '@echo off\r\necho un\r\npause\r\necho deux\r\npause\r\necho trois');
    const first = shell.run('attente');
    expect(first.text).toBe('un');
    const second = first.ask!.answer('');
    expect(second.text).toBe('deux');
    expect(second.ask!.answer('')).toMatchObject({ text: 'trois' });
  });

  it('signale une commande inconnue', () => {
    expect(run('coucou')).toContain("'coucou' n'est pas reconnu");
  });

  it('complète les noms, entre guillemets s\'il le faut', () => {
    expect(shell.complete('type u')).toEqual(['type un.txt']);
    expect(shell.complete('cd \\Mes')).toEqual(['cd "\\Mes documents"']);
  });

  it('dessine l\'arborescence', () => {
    shell.run('md a\\b');
    expect(run('tree')).toContain('└───a\n    └───b');
  });
});

describe('mode', () => {
  const port = () => usePortsStore.getState().settings.com1;
  const initial = usePortsStore.getState().settings;
  beforeEach(() => usePortsStore.setState({ settings: initial }));

  it('montre et change les réglages du port série', () => {
    expect(run('mode com1')).toMatch(/COM1:\n-+\n {4}Baud :\s+9600\n {4}Parité :\s+None/);
    expect(run('mode com1: baud=19200 parity=e data=7 stop=2 xon=on')).toMatch(/19200/);
    expect(port()).toMatchObject({ baud: 19200, parity: 'even', data: 7, stop: 2, flow: 'software' });
    run('mode com1:96,n,8,1');
    expect(port()).toMatchObject({ baud: 9600, parity: 'none', data: 8, stop: 1 });
  });

  it('refuse ce qui n’existe pas, sans rien changer', () => {
    expect(run('mode com2')).toContain("COM2 n'est pas disponible");
    expect(run('mode com1 baud=12345')).toContain('non valide');
    expect(run('mode com1 data=9')).toContain('data=9');
    expect(port()).toEqual(initial.com1);
  });

  it('suit le numéro donné au port', () => {
    usePortsStore.getState().change({ com1: { ...port(), number: 3 } });
    expect(run('mode')).toContain('COM3:');
    expect(run('mode com1')).toContain("n'est pas disponible");
  });
});

describe('explorer.exe', () => {
  it('s’arrête avec taskkill, disparaît de tasklist et revient quand on le lance', () => {
    expect(run('tasklist')).toContain('explorer.exe');
    expect(run('taskkill /f /im EXPLORER.EXE')).toMatch(/PID \d+ a été arrêté/);
    expect(useShellStore.getState().isRunning).toBe(false);
    expect(run('tasklist')).not.toContain('explorer.exe');
    expect(shell.run('taskkill /im explorer.exe').failed).toBe(true);
    for (const line of ['explorer', 'start explorer.exe', '\\WINDOWS\\explorer.exe']) {
      useShellStore.setState({ isRunning: false });
      expect(run(line), line).toBe('');
      expect(useShellStore.getState().isRunning, line).toBe(true);
    }
  });
});

describe('lecteurs', () => {
  it('change de lecteur et retrouve le dossier quitté', () => {
    expect(run('a:')).toContain('pas prêt');
    fs().insertMedium('usb-key');
    run('e:');
    expect(shell.cwd).toBe('E:\\');
    run('c:');
    expect(shell.cwd).toBe('C:\\essai');
    run('copy un.txt e:');
    expect(fs().readFile('E:\\un.txt')).toBe('première\r\nseconde');
  });

  it('formate une disquette après confirmation, avec son nom', () => {
    expect(run('format c:')).toContain('utilisé');
    fs().insertMedium('floppy-new');
    expect(run('a:')).toContain('système de fichiers connu');
    const name = shell.run('format a:').ask?.answer('');
    const done = name?.ask?.answer('DEVOIRS');
    expect(done?.text).toContain('Formatage terminé');
    done?.ask?.answer('n');
    expect(run('vol a:')).toContain('DEVOIRS');
    run('label a: AUTRE');
    expect(run('dir a:')).toContain("s'appelle AUTRE");
  });
});
