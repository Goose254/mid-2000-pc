import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import { findAppByExecutable } from '@/apps/registry';
import { START_MENU_PROGRAMS } from '@/apps/Programs/setup/folders';
import { getBaseName, useFsStore } from '@/common/fs';
import { renameEntry } from '@/common/fs/operations';
import { followRename, pinItem, setMenuOrder, unlistItem, useStartMenuItemsStore } from '@/common/stores/startMenuItemsStore';
import { findProgram, ProgramNode, readPrograms, writeProgramFiles } from '../programTree';

const fs = () => useFsStore.getState();
const all = () => Object.values(readPrograms()).flat();
const find = (id: string) => findProgram(all(), id);
const flatten = (nodes: ProgramNode[]): ProgramNode[] => nodes.flatMap((node) => [node, ...flatten(node.children ?? [])]);
const items = () => useStartMenuItemsStore.getState().settings;

beforeEach(() => {
  fs().reset();
  useStartMenuItemsStore.setState(useStartMenuItemsStore.getInitialState());
  writeProgramFiles();
});

describe('« Tous les programmes »', () => {
  it('a un raccourci par programme, vers un fichier qui le lance', () => {
    const programs = flatten(all()).filter(({ target }) => /\.(exe|msc|cpl)$/i.test(target));
    expect(programs.length).toBeGreaterThan(30);
    for (const { id, path, target } of programs) {
      expect(fs().readFile(path!), id).toBe(target);
      expect(fs().exists(target), target).toBe(true);
      expect(findAppByExecutable(getBaseName(target))?.id, target).toBe(id === 'defaults' ? 'appwiz.cpl' : id);
    }
  });

  it('ne montre pas deux fois une entrée qui a son fichier', () => {
    const labels = flatten(all()).map(({ label }) => label);
    expect(labels.filter((label) => label === 'Bloc-notes' || label === 'Notepad')).toHaveLength(1);
    expect(new Set(all().map(({ label }) => label)).size).toBe(all().length);
  });

  it('perd un raccourci supprimé, même réécrit, et le retrouve restauré', () => {
    fs().remove(find('notepad.exe')!.path!);
    writeProgramFiles();
    expect(find('notepad.exe')).toBeUndefined();
    fs().restore(fs().trash[0].id);
    expect(find('notepad.exe')).toBeDefined();
  });

  it('garde sa place à un programme dont le dossier change de nom', () => {
    pinItem('calc.exe');
    const { path } = find('accessories')!;
    followRename(path!, renameEntry(path!, 'Outils'));
    const moved = `${START_MENU_PROGRAMS}\\Outils\\${getBaseName(items().files['calc.exe'])}`;
    expect(items().pinned).toContain(moved);
    expect(find(moved)?.target).toBe('C:\\WINDOWS\\system32\\calc.exe');
    expect(find('accessories')).toBeUndefined();
  });

  it("suit l'ordre choisi, les nouveaux venus à la fin", () => {
    const ids = find('games')!.children!.map(({ id }) => id).reverse();
    setMenuOrder('games', ids);
    fs().writeFile(`${find('games')!.path}\\Aaa.lnk`, 'C:\\WINDOWS\\explorer.exe');
    const shown = find('games')!.children!;
    expect(shown.map(({ id }) => id).slice(0, -1)).toEqual(ids);
    expect(shown[shown.length - 1].label).toBe('Aaa');
  });

  it('« Supprimer de cette liste » vaut pour les deux listes', () => {
    pinItem('notepad.exe');
    unlistItem('notepad.exe');
    expect([...items().pinned, ...items().frequent]).not.toContain('notepad.exe');
  });
});
