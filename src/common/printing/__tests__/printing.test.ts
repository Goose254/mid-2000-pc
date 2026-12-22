import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePrintersStore } from '@/common/stores/printersStore';
import { expandHeader, isValidSetup, pageBox, parseRange, usePageStore } from '../page';
import { cancelJobs, changeJob, PAGE_MS, submitJob, usePrintJobs } from '../printJobs';

describe('mise en page', () => {
  const setup = usePageStore.getState().settings;

  it('retourne le papier en paysage et garde les marges', () => {
    const [portrait, landscape] = [pageBox(setup), pageBox({ ...setup, isLandscape: true })];
    expect([portrait.width, portrait.height]).toEqual([794, 1123]);
    expect([landscape.width, landscape.height]).toEqual([1123, 794]);
    expect(portrait.innerWidth).toBe(794 - 2 * 76);
  });

  it('refuse des marges qui se recouvrent', () => {
    expect(isValidSetup(setup)).toBe(true);
    expect(isValidSetup({ ...setup, left: 110, right: 100 })).toBe(false);
    expect(isValidSetup({ ...setup, top: NaN })).toBe(false);
  });

  it("lit les codes de l'en-tête du Bloc-notes", () => {
    const values = { file: 'note.txt', page: 3, date: '12/04/2005', time: '10:30' };
    expect(expandHeader('&f', values)).toEqual({ left: '', center: 'note.txt', right: '' });
    expect(expandHeader('&lA && B&rPage &p', values)).toEqual({ left: 'A & B', center: '', right: 'Page 3' });
  });

  it('lit une étendue de pages', () => {
    expect(parseRange('1-3, 5', 10)).toEqual([1, 2, 3, 5]);
    expect(parseRange('8-20', 10)).toEqual([8, 9, 10]);
    expect(parseRange('3-1', 10)).toBeNull();
    expect(parseRange('a', 10)).toBeNull();
  });
});

describe("file d'attente", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePrintJobs.setState({ jobs: [] });
    usePrintersStore.setState((state) => ({ settings: { ...state.settings, printers: [{ id: 'p', name: 'HP', model: 'HP', port: 'LPT1:', isPaused: false }], defaultId: 'p' } }));
  });
  const names = () => usePrintJobs.getState().jobs.map(({ document }) => document);

  it('imprime les documents dans l’ordre, page par page', () => {
    submitJob({ printerId: 'p', document: 'un', pages: 2, size: 1 });
    submitJob({ printerId: 'p', document: 'deux', pages: 1, size: 1 });
    vi.advanceTimersByTime(PAGE_MS);
    expect(usePrintJobs.getState().jobs.map(({ printed }) => printed)).toEqual([1, 0]);
    vi.advanceTimersByTime(2 * PAGE_MS);
    expect(names()).toEqual(['deux']);
    vi.advanceTimersByTime(2 * PAGE_MS);
    expect(names()).toEqual([]);
  });

  it('laisse passer les suivants devant un document suspendu', () => {
    submitJob({ printerId: 'p', document: 'un', pages: 1, size: 1 });
    submitJob({ printerId: 'p', document: 'deux', pages: 1, size: 1 });
    changeJob(usePrintJobs.getState().jobs[0].id, { isPaused: true });
    vi.advanceTimersByTime(3 * PAGE_MS);
    expect(names()).toEqual(['un']);
    cancelJobs(() => true);
    expect(names()).toEqual([]);
  });
});
