import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFileClipboardStore } from '../../stores/fileClipboardStore';
import { useRecycleBinStore } from '../../stores/recycleBinStore';
import { useFsStore } from '../fsStore';
import { createEntry, createShortcuts, pasteFiles, renameEntry, requestDeletion, transferFiles } from '../operations';
import { useUndoStore } from '../undoStore';

const DOCS = 'C:\\Mes documents';
const TEMP = 'C:\\WINDOWS\\Temp';
const FILE = `${DOCS}\\a.txt`;
const fs = () => useFsStore.getState();
const undo = () => useUndoStore.getState().undoLast();

beforeEach(() => {
  fs().reset();
  useUndoStore.setState({ entries: [] });
  useRecycleBinStore.setState({ options: { confirmDelete: true, bypassRecycleBin: false } });
  fs().writeFile(FILE, 'a');
});

describe('transferFiles', () => {
  it('déplace, puis annule', () => {
    expect(transferFiles([FILE], TEMP, 'move')).toBeNull();
    expect(fs().exists(FILE)).toBe(false);
    expect(fs().readFile(`${TEMP}\\a.txt`)).toBe('a');
    undo();
    expect(fs().readFile(FILE)).toBe('a');
    expect(fs().exists(`${TEMP}\\a.txt`)).toBe(false);
  });

  it('copie, puis annule', () => {
    transferFiles([FILE], TEMP, 'copy');
    expect(fs().exists(FILE) && fs().exists(`${TEMP}\\a.txt`)).toBe(true);
    undo();
    expect(fs().exists(`${TEMP}\\a.txt`)).toBe(false);
    expect(fs().trash).toEqual([]);
  });

  it('ne fait rien quand un fichier est déplacé sur place', () => {
    expect(transferFiles([FILE], DOCS, 'move')).toBeNull();
    expect(useUndoStore.getState().entries).toEqual([]);
  });

  it('signale les échecs sans arrêter le reste', () => {
    fs().writeFile(`${DOCS}\\b.txt`, 'b');
    fs().writeFile(`${TEMP}\\a.txt`, 'déjà là');
    expect(transferFiles([FILE, `${DOCS}\\b.txt`], TEMP, 'move')).toContain('a.txt');
    expect(fs().readFile(`${TEMP}\\a.txt`)).toBe('déjà là');
    expect(fs().exists(`${TEMP}\\b.txt`)).toBe(true);
  });
});

it('un fichier coupé ne se colle qu’une fois', () => {
  useFileClipboardStore.getState().setClipboard({ paths: [FILE], op: 'cut' });
  expect(pasteFiles(TEMP)).toBeNull();
  expect(useFileClipboardStore.getState().clipboard).toBeNull();
  expect(fs().exists(`${TEMP}\\a.txt`)).toBe(true);
});

it('renommer et créer s’annulent, dans l’ordre inverse', () => {
  const created = createEntry(DOCS, 'folder');
  renameEntry(FILE, 'z.txt');
  undo();
  expect(fs().exists(FILE)).toBe(true);
  undo();
  expect(fs().exists(created)).toBe(false);
  expect(() => undo()).not.toThrow();
});

it('un raccourci contient sa cible, et le raccourci d’un raccourci la même', () => {
  expect(createShortcuts([FILE], TEMP)).toBeNull();
  const [first] = fs().readDir(TEMP).filter((entry) => entry.name.endsWith('.lnk'));
  expect(fs().readFile(first.path)).toBe(FILE);
  createShortcuts([first.path], TEMP);
  const contents = fs().readDir(TEMP).filter((entry) => entry.name.endsWith('.lnk')).map((entry) => fs().readFile(entry.path));
  expect(contents).toEqual([FILE, FILE]);
});

describe('requestDeletion', () => {
  it('attend la confirmation, puis passe par la Corbeille', () => {
    const ask = vi.fn();
    const onDone = vi.fn();
    requestDeletion([FILE], false, ask, onDone);
    expect(fs().exists(FILE)).toBe(true);
    ask.mock.calls[0][0].onConfirm();
    expect(fs().trash).toHaveLength(1);
    expect(onDone).toHaveBeenCalledOnce();
    undo();
    expect(fs().exists(FILE)).toBe(true);
    expect(fs().trash).toEqual([]);
  });

  it('suit les propriétés de la Corbeille', () => {
    useRecycleBinStore.setState({ options: { confirmDelete: false, bypassRecycleBin: true } });
    const ask = vi.fn();
    requestDeletion([FILE], false, ask, () => undefined);
    expect(ask).not.toHaveBeenCalled();
    expect(fs().exists(FILE)).toBe(false);
    expect(fs().trash).toEqual([]);
  });
});

it('un fichier en lecture seule ne s’écrase pas', () => {
  fs().setAttributes(FILE, { readOnly: true });
  expect(() => fs().writeFile(FILE, 'b')).toThrow();
  expect(fs().stat(FILE)?.readOnly).toBe(true);
  fs().setAttributes(FILE, { readOnly: false });
  fs().writeFile(FILE, 'b');
  expect(fs().readFile(FILE)).toBe('b');
});
