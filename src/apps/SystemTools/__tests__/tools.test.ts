import { beforeEach, describe, expect, it } from 'vitest';
import { useInputStore } from '@/common/stores/inputStore';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { defragmentedMap, diskMap, fragmentation, tidyMap } from '../defrag';
import { addKey, childKeys, deleteKey, exportKey, findNext, HIVES, isCustomKey, renameKey, useCustomRegistry, valuesOf, writeValue } from '../registry';
import { changeSpeed, encodeWave, reverse } from '../wave';

const MOUSE = 'HKEY_CURRENT_USER\\Control Panel\\Mouse';
const ADVANCED = 'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced';

describe('Défragmenteur', () => {
  const map = diskMap(7, 0.4, 0.4);
  const files = (clusters: typeof map) => clusters.filter((cluster) => cluster === 'contiguous' || cluster === 'fragmented').length;

  it('range tout sans perdre de fichiers', () => {
    expect(fragmentation(map)).toBeGreaterThan(0.2);
    expect(fragmentation(tidyMap(map))).toBe(0);
    expect(files(tidyMap(map))).toBe(files(map));
  });

  it('garde autant de fichiers à chaque étape, et ne bouge pas les fichiers système', () => {
    for (const progress of [0, 0.1, 0.3, 0.5, 0.8, 0.99, 1]) {
      const step = defragmentedMap(map, progress);
      expect(files(step), String(progress)).toBe(files(map));
      map.forEach((cluster, index) => expect(step[index] === 'system').toBe(cluster === 'system'));
    }
    expect(defragmentedMap(map, 0)).toEqual(map);
    expect(defragmentedMap(map, 1)).toEqual(tidyMap(map));
  });
});

describe('Registre', () => {
  beforeEach(() => useCustomRegistry.getState().change({ keys: [], values: [] }));

  it('modifie les vrais réglages', () => {
    expect(writeValue({ path: MOUSE, name: 'DoubleClickSpeed', type: 'REG_SZ', data: '700' })).toBe(true);
    expect(useInputStore.getState().settings.doubleClickMs).toBe(700);
    writeValue({ path: ADVANCED, name: 'HideFileExt', type: 'REG_DWORD', data: 0 });
    expect(useFolderOptionsStore.getState().options.hideExtensions).toBe(false);
  });

  it('refuse une donnée hors limites', () => {
    expect(writeValue({ path: MOUSE, name: 'DoubleClickSpeed', type: 'REG_SZ', data: 'vite' })).toBe(false);
    expect(writeValue({ path: MOUSE, name: 'DoubleClickSpeed', type: 'REG_SZ', data: '5' })).toBe(false);
  });

  it('crée, renomme et supprime une clé avec son contenu', () => {
    addKey('HKEY_CURRENT_USER\\Software\\Essai');
    writeValue({ path: 'HKEY_CURRENT_USER\\Software\\Essai\\Sous-clé', name: 'x', type: 'REG_DWORD', data: 5 });
    const renamed = renameKey('HKEY_CURRENT_USER\\Software\\Essai', 'Autre');
    expect(childKeys('HKEY_CURRENT_USER\\Software')).toContain(renamed);
    expect(valuesOf(`${renamed}\\Sous-clé`).map(({ data }) => data)).toContain(5);
    deleteKey(renamed);
    expect(childKeys('HKEY_CURRENT_USER\\Software')).not.toContain(renamed);
  });

  it('protège les clés de Windows', () => {
    expect(isCustomKey(HIVES[0])).toBe(false);
    expect(isCustomKey('HKEY_CURRENT_USER\\Control Panel')).toBe(false);
    addKey('HKEY_CURRENT_USER\\Control Panel\\Mouse\\Moi');
    expect(isCustomKey('HKEY_CURRENT_USER\\Control Panel\\Mouse\\Moi')).toBe(true);
  });

  it('trouve la valeur suivante, puis plus rien', () => {
    const found = findNext('MouseTrails', { path: HIVES[0], name: null });
    expect(found).toEqual({ path: MOUSE, name: 'MouseTrails' });
    expect(findNext('MouseTrails', found!)).toBeNull();
  });

  it('exporte un fichier .reg', () => {
    expect(exportKey(MOUSE)).toMatch(/^Windows Registry Editor Version 5\.00\n\n\[HKEY_CURRENT_USER\\Control Panel\\Mouse\]\n"DoubleClickSpeed"="\d+"/);
  });
});

describe('Magnétophone', () => {
  it('écrit un fichier .wav de 8 bits', () => {
    const bytes = encodeWave(Float32Array.from([0, 1, -1]));
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('RIFF');
    expect([...bytes.slice(44)]).toEqual([128, 255, 0]);
  });

  it('accélère et inverse', () => {
    const samples = Float32Array.from([1, 2, 3, 4]);
    expect([...changeSpeed(samples, 2)]).toEqual([1, 3]);
    expect([...reverse(samples)]).toEqual([4, 3, 2, 1]);
  });
});
