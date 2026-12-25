import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { FatEntry, FatVolume, FLOPPY_SECTORS, FloppyFullError, isFatFolder, readFloppy, sectorOwners, writeFloppy } from '../fat12';

const kolibri = new Uint8Array(readFileSync('programs/kolibrios/kolibri.img'));
/** Une seconde paire : la FAT ne compte que de deux en deux. */
const TIME = new Date(2005, 9, 13, 2, 14, 26).getTime();
const text = (content: string): Uint8Array => new TextEncoder().encode(content);
const file = (name: string, bytes = text(name)): FatEntry => ({ name, bytes, time: TIME });
const folder = (name: string, children: FatEntry[]): FatEntry => ({ name, children, time: TIME });

/** Chemin de chaque fichier, et ses octets. */
const flatten = (entries: FatEntry[], path = ''): [string, Uint8Array][] =>
  entries.flatMap((entry) => (isFatFolder(entry) ? flatten(entry.children, `${path}${entry.name}/`) : [[path + entry.name, entry.bytes] as [string, Uint8Array]]));

describe('disquette en FAT12', () => {
  it('se lit comme une vraie : celle de KolibriOS', () => {
    const volume = readFloppy(kolibri)!;
    const files = new Map(flatten(volume.children));
    expect(files.size).toBe(275);
    expect(files.get('KERNEL.MNT')!.length).toBe(108_737);
    expect([...files.keys()]).toContain('File Managers/KFAR');
    expect(new TextDecoder().decode(files.get('LANG.INC'))).toContain('en_US');
  });

  it('se réécrit sans rien perdre, avec son secteur de démarrage', () => {
    const volume = readFloppy(kolibri)!;
    const again = writeFloppy(volume, kolibri);
    expect(again.length).toBe(FLOPPY_SECTORS * 512);
    expect(again.slice(0, 512)).toEqual(kolibri.slice(0, 512));
    const [before, after] = [volume, readFloppy(again)!].map(({ children }) => flatten(children));
    expect(after.map(([path]) => path)).toEqual(before.map(([path]) => path));
    expect(after.every(([, bytes], index) => Buffer.compare(Buffer.from(bytes), Buffer.from(before[index][1])) === 0)).toBe(true);
  });

  it('garde les noms longs, les accents, les dates et les attributs', () => {
    const volume: FatVolume = {
      label: 'EXPOSÉ',
      children: [
        { ...file("Plan de l'exposé.txt"), readOnly: true } as FatEntry,
        file('À faire.txt'),
        file('minuscules'),
        file('VIDE.TXT', new Uint8Array()),
        folder('Photos de vacances', [file('Coucher de soleil sur la plage de Palavas.jpg'), file('Coucher de soleil sur la plage de Sète.jpg'), folder('Encore', [{ ...file('caché.txt'), hidden: true } as FatEntry])]),
      ],
    };
    const read = readFloppy(writeFloppy(volume))!;
    expect(read.label).toBe('EXPOSE');
    expect(read.children).toEqual(volume.children);
  });

  it('donne des noms courts différents à ce qui se ressemble', () => {
    const names = Array.from({ length: 12 }, (_, index) => `Une photo un peu longue ${index}.jpeg`);
    const image = writeFloppy({ label: '', children: names.map((name) => file(name)) });
    const shorts = [...new TextDecoder('latin1').decode(image.slice(19 * 512, 33 * 512)).matchAll(/UNEPH[~0-9A-Z]{3}JPE/g)].map(([name]) => name);
    expect(new Set(shorts).size).toBe(names.length);
    expect(readFloppy(image)!.children.map(({ name }) => name)).toEqual(names);
  });

  it('sait à qui est chaque secteur', () => {
    const volume = readFloppy(kolibri)!;
    const image = writeFloppy(volume, kolibri);
    const owners = sectorOwners(volume);
    const files = new Map(flatten(volume.children));
    expect(owners).toHaveLength(FLOPPY_SECTORS);
    expect(owners.slice(0, 33).every((owner) => owner === null)).toBe(true);
    const start = owners.indexOf('KERNEL.MNT');
    expect(image.slice(start * 512, start * 512 + 108_737)).toEqual(new Uint8Array(files.get('KERNEL.MNT')!));
    expect(owners.filter((owner) => owner === 'KERNEL.MNT')).toHaveLength(213);
  });

  it('refuse ce qui déborde, et ce qui n’est pas une disquette', () => {
    expect(() => writeFloppy({ label: '', children: [file('GROS.BIN', new Uint8Array(1_457_665))] })).toThrow(FloppyFullError);
    expect(readFloppy(writeFloppy({ label: '', children: [file('PLEIN.BIN', new Uint8Array(1_457_664).fill(7))] }))!.children).toHaveLength(1);
    expect(() => writeFloppy({ label: '', children: Array.from({ length: 225 }, (_, index) => file(`F${index}`)) })).toThrow(FloppyFullError);
    expect(readFloppy(new Uint8Array(1_474_560))).toBeNull();
    expect(readFloppy(new Uint8Array(12))).toBeNull();
  });

  it('ne tourne pas en rond dans une chaîne abîmée', () => {
    const image = writeFloppy({ label: '', children: [file('BOUCLE.TXT', new Uint8Array(1500).fill(1))] });
    // Le deuxième bloc renvoie au premier.
    image[512 + 4] = (image[512 + 4] & 0x0f) | 0x20;
    image[512 + 5] = 0;
    expect(readFloppy(image)!.children[0]).toMatchObject({ name: 'BOUCLE.TXT' });
  });
});
