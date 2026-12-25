import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';

import { bootStep } from '@/common/boot/bootTarget';
import { FsFileNode, FsFolderNode, FsMedium, isKolibriDisk, mediumIn, shownText, useFsStore } from '@/common/fs';
import { FatEntry, isFatFolder, readFloppy, writeFloppy } from '@/common/fs/fat12';
import { changedFiles, imageOf, julienFiles, mergeImage, originalsOf, ownersOf } from '../disquette/floppy';
import { Keyboard, KeyInput } from '../disquette/keyboard';
import en from '../texts/en.json';
import fr from '../texts/fr.json';

const original = new Uint8Array(readFileSync('programs/kolibrios/kolibri.img'));
const originals = originalsOf(original);
const fs = () => useFsStore.getState();
const inDrive = (): FsMedium => mediumIn(fs().media, 'A:')!;
const text = (content: string): Uint8Array => new TextEncoder().encode(content);
const entryAt = (entries: FatEntry[], [name, ...rest]: string[]): FatEntry | undefined => {
  const entry = entries.find((candidate) => candidate.name === name);
  return entry && rest.length > 0 && isFatFolder(entry) ? entryAt(entry.children, rest) : entry;
};
const readAt = (image: Uint8Array, path: string): string => new TextDecoder().decode((entryAt(readFloppy(image)!.children, path.split('/')) as { bytes: Uint8Array }).bytes);

/** L'image, avec un fichier de plus ou un fichier réécrit, comme après le passage de KolibriOS. */
const rewritten = (image: Uint8Array, name: string, bytes: Uint8Array): Uint8Array => {
  const { label, children } = readFloppy(image)!;
  return writeFloppy({ label, children: [...children.filter((child) => child.name !== name), { name, bytes, time: Date.now() }] }, image);
};

beforeEach(() => {
  fs().reset();
  fs().insertMedium('floppy-new');
});

describe('la disquette de Julien', () => {
  const write = () => fs().formatDrive('A:', 'KOLIBRI', julienFiles(original, fr.disquette.note));

  it('démarre un autre système, tant que son noyau y est', () => {
    write();
    expect(isKolibriDisk(inDrive())).toBe(true);
    expect(bootStep('Floppy', fs())).toEqual({ kind: 'kolibri' });
    fs().writeFile('A:\\KERNEL.MNT', 'ceci n’est pas un noyau');
    expect(bootStep('Floppy', fs())).toEqual({ kind: 'failure', failure: 'ntldrFat' });
    fs().remove('A:\\KERNEL.MNT');
    expect(bootStep('Floppy', fs())).toEqual({ kind: 'failure', failure: 'ntldrFat' });
  });

  it('porte KolibriOS tel quel, sauf deux icônes et le mot de Julien', () => {
    write();
    const image = imageOf(inDrive(), original, originals)!;
    const copy = originalsOf(image);
    expect(image.slice(0, 512)).toEqual(original.slice(0, 512));
    const changed = [...copy].filter(([path, bytes]) => Buffer.compare(Buffer.from(bytes), Buffer.from(originals.get(path) ?? [])) !== 0).map(([path]) => path);
    expect(changed.sort()).toEqual(['JULIEN.TXT', 'SETTINGS/ICON.INI']);
    expect(copy.size).toBe(originals.size + 1);
    expect(readAt(image, 'SETTINGS/ICON.INI')).toMatch(/name=JULIEN\r\npath=TINYPAD\r\nparam=\/sys\/JULIEN.TXT\r\nico=117\r\n/);
    expect(readAt(image, 'SETTINGS/ICON.INI')).not.toMatch(/KOSILKA|XONIX/);
  });

  it('remplace les deux icônes qui ne mènent nulle part, et aucune autre', () => {
    const icons = new TextDecoder().decode(originals.get('SETTINGS/ICON.INI'));
    const present = new Set([...originals.keys()].map((path) => path.toUpperCase()));
    const missing = [...icons.matchAll(/name=(.*)\r\npath=(.*)\r\n/g)].filter(([, , path]) => !present.has(path.toUpperCase().replace(/^\/SYS\//, ''))).map(([, name]) => name);
    expect(missing).toEqual(['XONIX', 'KOSILKA']);
    expect(present.has('GAMES/TANKS')).toBe(true);
  });

  it('montre ses textes et ses images à Windows, et garde le reste par son nom', () => {
    write();
    const contentAt = (path: string) => fs().node(path) as FsFileNode;
    expect(contentAt('A:\\JULIEN.TXT').content).toContain("KolibriOS");
    expect(contentAt('A:\\SETTINGS\\SYSTEM.INI').content).toContain('[system]');
    expect(contentAt('A:\\HOME.PNG').dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(contentAt('A:\\GAMES\\TETRIS')).toMatchObject({ content: 'builtin:kolibri/GAMES/TETRIS/1137', size: 1137 });
    // Le Bloc-notes montre du charabia, comme pour tout programme, pas ce nom-là.
    expect(shownText(contentAt('A:\\GAMES\\TETRIS').content)).toMatch(/^KPCK/);
    expect(shownText('builtin:kolibri')).not.toContain('builtin');
    expect(shownText('mot de passe')).toBe('mot de passe');
  });

  it('sait ce que la tête écrit à chaque secteur', () => {
    const owners = ownersOf(julienFiles(original, fr.disquette.note), originals);
    expect(owners).toHaveLength(2880);
    expect(owners.filter((owner) => owner === 'KERNEL.MNT')).toHaveLength(213);
    expect(owners).toContain('JULIEN.TXT');
  });

  it('dit la même chose dans les deux langues, sans une lettre que KolibriOS ne connaît pas', () => {
    for (const { disquette } of [fr, en]) {
      expect(disquette.note).toMatch(/^[\x20-\x7e\n]+$/);
      expect(Math.max(...disquette.note.split('\n').map((line) => line.length))).toBeLessThanOrEqual(60);
    }
  });
});

describe('une disquette entre deux systèmes', () => {
  it('va de Windows à KolibriOS avec ses noms longs et ses textes', () => {
    fs().insertMedium('floppy-homework');
    const image = imageOf(inDrive(), original, originals)!;
    expect(readFloppy(image)!.label).toBe('EXPOSE');
    expect(readAt(image, "Plan de l'exposé.txt")).toContain('LES VOLCANS');
  });

  it('n’a rien à écrire quand rien n’a changé', () => {
    fs().insertMedium('floppy-homework');
    const { root } = inDrive();
    expect(mergeImage(root!, imageOf(inDrive(), original, originals)!, originals)).toBe(root);
    expect(mergeImage(root!, new Uint8Array(1_474_560), originals)).toBe(root);
  });

  it('en revient avec ce que l’autre y a écrit ; le reste garde sa place et sa date', () => {
    fs().insertMedium('floppy-homework');
    const medium = inDrive();
    const image = rewritten(rewritten(imageOf(medium, original, originals)!, 'BRAVO.TXT', text('Bien vu')), 'À faire.txt', text('- rien'));
    const after = mergeImage(medium.root!, image, originals);
    expect(changedFiles(medium.root!, after).map(({ name }) => name).sort()).toEqual(['BRAVO.TXT', 'À faire.txt']);
    fs().rewriteMedium(medium.id, after);
    expect(fs().readFile('A:\\BRAVO.TXT')).toBe('Bien vu');
    expect(fs().readFile('A:\\À faire.txt')).toBe('- rien');
    expect(fs().node("A:\\Plan de l'exposé.txt")).toEqual(medium.root!.children.find(({ name }) => name.startsWith('Plan')));
  });

  it('garde ce que KolibriOS a changé chez lui, dossier par dossier', () => {
    fs().insertMedium('floppy-new');
    fs().formatDrive('A:', 'KOLIBRI', julienFiles(original, 'mot'));
    const { root } = inDrive();
    const image = imageOf(inDrive(), original, originals)!;
    const volume = readFloppy(image)!;
    const settings = entryAt(volume.children, ['SETTINGS', 'SYSTEM.INI']) as { bytes: Uint8Array };
    settings.bytes = text('[mouse]\r\nspeed=9\r\n');
    const after = mergeImage(root!, writeFloppy(volume, image), originals);
    expect(changedFiles(root!, after).map(({ name }) => name)).toEqual(['SYSTEM.INI']);
    // Un dossier où rien n'a bougé est exactement le même.
    const folderIn = (folder: FsFolderNode, name: string) => folder.children.find((child) => child.name === name);
    expect(folderIn(after, 'GAMES')).toBe(folderIn(root!, 'GAMES'));
  });

  it('laisse sa place à un fichier dont on ne connaît que la taille', () => {
    fs().formatDrive('A:', '', [{ ...julienFiles(original, 'mot').find(({ name }) => name === 'CALC')!, name: 'GROS.BIN', content: 'builtin:inconnu/5000', size: 5000 } as FsFileNode]);
    const [file] = readFloppy(imageOf(inDrive(), original, originals)!)!.children as { bytes: Uint8Array }[];
    expect(file.bytes).toHaveLength(5000);
    expect(mergeImage(inDrive().root!, imageOf(inDrive(), original, originals)!, originals)).toBe(inDrive().root);
  });
});

describe('le clavier de KolibriOS', () => {
  const typed = (run: (keyboard: Keyboard) => void): string => {
    const codes: number[] = [];
    run(new Keyboard((code) => codes.push(code)));
    return codes.map((code) => code.toString(16)).join(' ');
  };
  const key = (name: string, code = '', more: Partial<KeyInput> = {}): KeyInput => ({ key: name, code, ctrlKey: false, shiftKey: false, altKey: false, ...more });

  it('tape ce qui est écrit sur les touches : le « a » d’un clavier français', () => {
    expect(typed((keyboard) => { keyboard.press(key('a', 'KeyQ')); keyboard.release(key('a', 'KeyQ')); })).toBe('1e 9e');
  });

  it('prête Maj le temps d’une touche, ou la reprend', () => {
    // « 1 » demande Maj sur un clavier français, pas là-bas.
    expect(typed((keyboard) => {
      keyboard.press(key('Shift', 'ShiftLeft', { shiftKey: true }));
      keyboard.press(key('1', 'Digit1', { shiftKey: true }));
      keyboard.press(key('2', 'Digit2', { shiftKey: true }));
      keyboard.release(key('2', 'Digit2', { shiftKey: true }));
    })).toBe('2a aa 2 3 83 2a');
    // « ! » n'en demande pas ici, mais là-bas si.
    expect(typed((keyboard) => { keyboard.press(key('!', 'Slash')); keyboard.release(key('!', 'Slash')); })).toBe('2a 2 82 aa');
  });

  it('comprend AltGr, les accents et les raccourcis', () => {
    const altGraph = { ctrlKey: true, altKey: true, getModifierState: (name: string) => name === 'AltGraph' };
    expect(typed((keyboard) => { keyboard.press(key('@', 'Digit0', altGraph)); })).toBe('2a 3');
    expect(typed((keyboard) => { keyboard.press(key('é', 'Digit2')); })).toBe('12');
    expect(typed((keyboard) => { keyboard.press(key('s', 'KeyS', { ctrlKey: true })); keyboard.release(key('s', 'KeyS')); })).toBe('1d 1f 9f 9d');
  });

  it('envoie les flèches, et ne garde rien d’enfoncé quand la fenêtre s’en va', () => {
    expect(typed((keyboard) => { keyboard.press(key('ArrowLeft', 'ArrowLeft')); keyboard.releaseAll(); })).toBe('e0 4b e0 cb');
    // Un bouton de la façade n'a pas de touche à relâcher.
    expect(typed((keyboard) => { keyboard.press(key('Enter')); })).toBe('1c 9c');
    expect(typed((keyboard) => { expect(keyboard.press(key('€', 'KeyE'))).toBe(false); })).toBe('');
  });
});
