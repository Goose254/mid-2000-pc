import { describe, expect, it } from 'vitest';
import { formatIni, parseIni } from '../exe/ini';
import { parseProgram, uninstallerOf, withoutSetup } from '../exe/format';
import catalog from '../wasm/catalog.json';
import { programBytes } from './programs';

describe.each(catalog.programs)('fichier $file', ({ id, name, version, size }) => {
  const bytes = programBytes(id);

  it('est un programme d’installation complet', () => {
    const data = parseProgram(bytes)?.setup?.data ?? [];
    expect(data.reduce((total, part) => total + part.size, bytes.length)).toBe(size);
    const file = parseProgram(bytes)!;
    expect(file).toMatchObject({ kind: 'setup', about: { id, name, version } });
    expect(file.setup!.licence.fr).toMatch(new RegExp(name, 'i'));
    expect(file.setup!.licence.en).toMatch(new RegExp(name, 'i'));
    expect(file.icon).toMatch(/^data:image\/svg\+xml,%3Csvg/);
  });

  it('donne le programme seul, puis son désinstalleur', () => {
    const program = withoutSetup(bytes);
    expect(program.length).toBeLessThan(bytes.length);
    expect(parseProgram(program)).toMatchObject({ kind: 'program', about: { id } });
    expect(parseProgram(program)!.setup).toBeUndefined();
    const uninstaller = uninstallerOf(program);
    expect(uninstaller.length).toBeLessThan(10_000);
    expect(parseProgram(uninstaller)).toMatchObject({ kind: 'uninstaller', about: { id } });
  });

  it('ne livre aucun chemin de la machine qui l’a compilé', () => {
    const text = Buffer.from(bytes).toString('latin1');
    expect(text).not.toMatch(/[a-z]:[\\/]users[\\/]|\/home\/|\.cargo[\\/]/i);
  });
});

describe('fichier abîmé', () => {
  const bytes = programBytes('souffrepc');

  it('refuse un fichier tronqué, vide ou d’un autre type', () => {
    expect(parseProgram(bytes.subarray(0, bytes.length - 40))).toBeNull();
    expect(parseProgram(new Uint8Array())).toBeNull();
    expect(parseProgram(new TextEncoder().encode('Bonjour'))).toBeNull();
  });

  it('refuse un code modifié', () => {
    const damaged = bytes.slice();
    damaged.fill(0xff, 1000, 1100);
    expect(parseProgram(damaged)).toBeNull();
  });
});

describe('réglages .ini', () => {
  it('relit ce qu’il écrit, même avec un « = » dans la valeur', () => {
    const values = { Record: '224', Formule: 'a=b' };
    expect(parseIni(formatIni('SouffrePC', values))).toEqual(values);
  });

  it('ignore les commentaires et ne laisse pas une valeur ajouter une ligne', () => {
    expect(parseIni('[X]\r\n; note=1\r\nA=1\r\n')).toEqual({ A: '1' });
    expect(parseIni(formatIni('X', { A: '1\r\nB=2' }))).toEqual({ A: '1 B=2' });
  });
});
