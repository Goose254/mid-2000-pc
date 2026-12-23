import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFsStore } from '@/common/fs';
import { dropOperation, startTransfer, useFileJobsStore } from '../fileJobsStore';

const fs = () => useFsStore.getState();
const jobs = () => useFileJobsStore.getState();

beforeEach(() => {
  fs().reset();
  useFileJobsStore.setState({ jobs: [], dropMenu: null });
  fs().mkdir('C:\\a');
  fs().mkdir('C:\\b');
  for (const name of ['un.txt', 'deux.txt']) {
    fs().writeFile(`C:\\a\\${name}`, 'neuf');
    fs().writeFile(`C:\\b\\${name}`, 'vieux');
  }
});

const both = ['C:\\a\\un.txt', 'C:\\a\\deux.txt'];

describe('copies vues par l’utilisateur', () => {
  it('se font tout de suite quand rien ne gêne', () => {
    const onDone = vi.fn();
    fs().mkdir('C:\\c');
    startTransfer(both, 'C:\\c', 'copy', onDone);
    expect(jobs().jobs).toHaveLength(0);
    expect(onDone).toHaveBeenCalledWith(null);
    expect(fs().readDir('C:\\c')).toHaveLength(2);
  });

  it('demandent fichier par fichier s’il faut remplacer', () => {
    startTransfer(both, 'C:\\b', 'copy', () => {});
    const [{ id, conflicts }] = jobs().jobs;
    expect(conflicts).toEqual(both);
    jobs().answer(id, 'no');
    jobs().answer(id, 'yes');
    expect(jobs().jobs).toHaveLength(0);
    expect(fs().readFile('C:\\b\\un.txt')).toBe('vieux');
    expect(fs().readFile('C:\\b\\deux.txt')).toBe('neuf');
  });

  it('remplacent tout, ou rien du tout', () => {
    startTransfer(both, 'C:\\b', 'move', () => {});
    jobs().answer(jobs().jobs[0].id, 'cancel');
    expect(fs().readFile('C:\\b\\un.txt')).toBe('vieux');
    startTransfer(both, 'C:\\b', 'move', () => {});
    jobs().answer(jobs().jobs[0].id, 'all');
    expect(fs().readDir('C:\\a')).toHaveLength(0);
    expect(fs().readFile('C:\\b\\un.txt')).toBe('neuf');
  });

  it('prennent du temps vers une disquette', () => {
    fs().insertMedium('floppy-new');
    fs().formatDrive('A:');
    startTransfer(both, 'A:\\', 'copy', () => {});
    const [job] = jobs().jobs;
    expect(job.duration).toBeGreaterThan(1000);
    expect(fs().readDir('A:\\')).toHaveLength(0);
    jobs().finish(job.id);
    expect(fs().readDir('A:\\')).toHaveLength(2);
  });
});

it('copie d’un lecteur à l’autre, déplace sur le même', () => {
  const keys = { ctrlKey: false, shiftKey: false };
  expect(dropOperation(both, 'C:\\b', keys)).toBe('move');
  expect(dropOperation(both, 'A:\\', keys)).toBe('copy');
  expect(dropOperation(both, 'A:\\', { ...keys, shiftKey: true })).toBe('move');
  expect(dropOperation(both, 'C:\\b', { ...keys, ctrlKey: true })).toBe('copy');
});
