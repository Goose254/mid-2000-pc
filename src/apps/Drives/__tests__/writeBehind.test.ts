import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFsStore } from '@/common/fs';
import { useDiskPolicyStore } from '@/common/stores/diskPolicyStore';
import { lostWrites, WRITE_DELAY_MS } from '../writeBehind';

const fs = () => useFsStore.getState();
const optimize = (isKeyCached: boolean) => useDiskPolicyStore.getState().change({ isKeyCached });

beforeEach(() => {
  vi.useFakeTimers();
  fs().reset();
  fs().insertMedium('usb-key');
});
afterEach(() => {
  optimize(false);
  vi.useRealTimers();
});

describe('clé USB arrachée', () => {
  it('ne perd rien quand elle est optimisée pour une suppression rapide', () => {
    fs().writeFile('E:\\lettre.txt', 'a');
    expect(lostWrites()).toBeNull();
  });

  it('perd ce que Windows gardait encore, et rien d’autre', () => {
    optimize(true);
    fs().writeFile('E:\\ancien.txt', 'a');
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    fs().mkdir('E:\\dossier');
    fs().writeFile('E:\\dossier\\neuf.txt', 'b');
    fs().writeFile('C:\\ailleurs.txt', 'c');
    const lost = lostWrites()!;
    expect(lost.file).toBe('E:\\dossier');
    fs().ejectDrive('E:', lost.root);
    fs().insertMedium('usb-key');
    expect(fs().exists('E:\\ancien.txt')).toBe(true);
    expect(fs().exists('E:\\dossier')).toBe(false);
    expect(fs().exists('C:\\ailleurs.txt')).toBe(true);
  });

  it('a tout écrit une fois éjectée par Windows', () => {
    optimize(true);
    fs().writeFile('E:\\lettre.txt', 'a');
    fs().ejectDrive('E:');
    fs().insertMedium('usb-key');
    expect(lostWrites()).toBeNull();
    expect(fs().exists('E:\\lettre.txt')).toBe(true);
  });
});
