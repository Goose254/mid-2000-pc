import { beforeEach, describe, expect, it } from 'vitest';

import { formatRegFile, fromBytes, parseRegFile, toBytes } from '../regFile';
import { exportKey, importKeys, RegistryValue, useCustomRegistry, valuesOf } from '../registry';

const KEY = 'HKEY_CURRENT_USER\\Software\\Essai';
const VALUES: RegistryValue[] = [
  { path: KEY, name: '', type: 'REG_SZ', data: 'C:\\Mes "documents"' },
  { path: KEY, name: 'Nombre', type: 'REG_DWORD', data: 4294967295 },
  { path: KEY, name: 'Octets', type: 'REG_BINARY', data: Array.from({ length: 60 }, (_, index) => index.toString(16).padStart(2, '0')).join(' ') },
  { path: KEY, name: 'Chaînes', type: 'REG_MULTI_SZ', data: 'une\ndeux' },
  { path: KEY, name: 'Chemin', type: 'REG_EXPAND_SZ', data: '%SystemRoot%\\é' },
];

describe('fichiers .reg', () => {
  beforeEach(() => useCustomRegistry.getState().change({ keys: [], values: [] }));

  it('rend chaque type à l’identique après un aller-retour', () => {
    for (const { type, data } of VALUES) expect(fromBytes(type, toBytes({ type, data }))).toBe(data);
    const commands = parseRegFile(formatRegFile([KEY], VALUES).replace(/\n/g, '\r\n'))!;
    expect(commands[0]).toEqual({ kind: 'key', path: KEY });
    expect(commands.slice(1)).toEqual(VALUES.map((value) => ({ kind: 'value', value })));
  });

  it('inscrit puis supprime des valeurs', () => {
    expect(importKeys(formatRegFile([KEY], VALUES))).toBe('done');
    expect(valuesOf(KEY)).toHaveLength(5);
    expect(exportKey(KEY)).toContain('"Nombre"=dword:ffffffff');
    expect(importKeys(`REGEDIT4\n\n[${KEY}]\n"Nombre"=-\n`)).toBe('done');
    expect(valuesOf(KEY)).toHaveLength(4);
    expect(importKeys(`REGEDIT4\n\n[-${KEY}]\n`)).toBe('done');
    expect(valuesOf(KEY)).toHaveLength(1);
  });

  it('refuse un autre fichier et protège les clés de Windows', () => {
    expect(importKeys('Bonjour')).toBe('invalid');
    expect(importKeys('REGEDIT4\n\n[-HKEY_CURRENT_USER\\Control Panel]\n')).toBe('partial');
  });
});
