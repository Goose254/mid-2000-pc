import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { computeSystemMetrics } from '@/apps/TaskManager/utils/processMetrics';
import { minimizedPlace, minimizedWindows, placeAt } from '@/components/organisms/Window/minimized';
import { resetSession } from '@/common/session';
import { endShell } from '@/common/shell';
import type { AppInstance } from '@/common/types/appTemplate';
import type { WindowInfo } from '@/common/types/window';
import { isSecurityKeys } from '@/common/utils/securityKeys';
import { onWindowsStarted } from '@/common/windowsStart';
import { useAppsStore } from '../appsStore';
import { useBalloonStore } from '../balloonStore';
import { useFileJobsStore } from '../fileJobsStore';
import { SHELL_APP, SHELL_PID, useShellStore } from '../shellStore';
import { useStartMenuStore } from '../startMenuStore';

const running = () => useShellStore.getState().isRunning;
const instance = (pid: string, appId: string): AppInstance => ({ pid, appId, control: { killInstance: vi.fn() } });
const folder = () => instance('explorer.exe-1', SHELL_APP);
const notepad = () => instance('notepad.exe-2', 'notepad.exe');
const images = (instances: AppInstance[]) => computeSystemMetrics(instances, 1).processes.map(({ imageName }) => imageName);

beforeEach(() => {
  onWindowsStarted();
  resetSession();
});
afterEach(() => vi.unstubAllGlobals());

describe('explorer.exe', () => {
  it('emporte les dossiers, le menu Démarrer, les bulles et les copies, mais pas les autres programmes', () => {
    useAppsStore.setState({ instances: [folder(), notepad()] });
    useStartMenuStore.setState({ isStartMenuVisible: true });
    useBalloonStore.getState().show({ anchor: 'clock', title: '', text: '' });
    useFileJobsStore.setState({ jobs: [{ id: 1 }] as never });
    endShell();
    expect(running()).toBe(false);
    expect(useAppsStore.getState().instances.map(({ appId }) => appId)).toEqual(['notepad.exe']);
    expect(useStartMenuStore.getState().isStartMenuVisible).toBe(false);
    expect(useBalloonStore.getState().balloon).toBeNull();
    expect(useFileJobsStore.getState().jobs).toEqual([]);
  });

  it('revient seul quand on lance l’Explorateur sans lui demander de dossier', async () => {
    endShell();
    expect(await useAppsStore.getState().openApp(SHELL_APP)).toBeNull();
    expect(running()).toBe(true);
    expect(useAppsStore.getState().getInstancesByAppId(SHELL_APP)).toEqual([]);
  });

  it('ne fait qu’un seul processus avec ses dossiers, absent de la liste une fois terminé', () => {
    expect(images([folder(), notepad()]).filter((name) => name === SHELL_APP)).toHaveLength(1);
    expect(computeSystemMetrics([folder()], 1).processes.some(({ pid }) => pid === SHELL_PID)).toBe(true);
    endShell();
    expect(images([notepad()])).toContain('notepad.exe');
    expect(images([notepad()])).not.toContain(SHELL_APP);
  });

  it('manque en « Invite de commandes en mode sans échec », même après une fermeture de session', () => {
    onWindowsStarted(['/SAFEBOOT:MINIMAL(ALTERNATESHELL)']);
    expect(running()).toBe(false);
    useShellStore.setState({ isRunning: true });
    resetSession();
    expect(running()).toBe(false);
    onWindowsStarted(['/SAFEBOOT:MINIMAL']);
    expect(running()).toBe(true);
  });

  it('revient à la session suivante', () => {
    endShell();
    resetSession();
    expect(running()).toBe(true);
  });

  it('perd les bulles qu’aucune icône ne peut montrer', () => {
    endShell();
    useBalloonStore.getState().show({ anchor: 'clock', title: '', text: '' });
    expect(useBalloonStore.getState()).toMatchObject({ balloon: null, waiting: [] });
  });
});

describe('fenêtres réduites sans barre des tâches', () => {
  it('se rangent en bas à gauche, vers la droite, puis au-dessus', () => {
    vi.stubGlobal('window', { innerWidth: 500, innerHeight: 400 });
    expect([0, 1, 2, 3].map(placeAt).map(({ x, y }) => [x, y])).toEqual([[0, 340], [160, 340], [320, 340], [0, 310]]);
    vi.stubGlobal('window', { innerWidth: 120, innerHeight: 400 });
    expect([0, 1].map(placeAt).map(({ x, y }) => [x, y])).toEqual([[0, 340], [0, 310]]);
  });

  it('gardent leur place, et celle qui se libère sert à la suivante', () => {
    vi.stubGlobal('window', { innerWidth: 1280, innerHeight: 800 });
    const list = (...ids: string[]) => minimizedWindows(['a', 'b', 'c', 'd'].map((id) => ({ id, isMinimized: ids.includes(id) }) as WindowInfo)).map(({ id }) => [id, minimizedPlace(id).x / 160]);
    expect(list('a', 'b', 'c')).toEqual([['a', 0], ['b', 1], ['c', 2]]);
    expect(list('b', 'c')).toEqual([['b', 1], ['c', 2]]);
    expect(list('b', 'c', 'd')).toEqual([['b', 1], ['c', 2], ['d', 0]]);
    expect(list()).toEqual([]);
  });

  it('réservent la place de celle qui est en chemin, et ignorent celles d’un autre bureau', () => {
    const windows = [{ id: 'a', animationState: 'minimizing' }, { id: 'b', isMinimized: true, isElsewhere: true }, { id: 'c', isMinimized: true }] as WindowInfo[];
    vi.stubGlobal('window', { innerWidth: 1280, innerHeight: 800 });
    expect(minimizedPlace('a').x).toBe(0);
    expect(minimizedWindows(windows).map(({ id }) => id)).toEqual(['c']);
    expect(minimizedPlace('c').x).toBe(160);
    minimizedWindows([]);
  });
});

describe('Ctrl+Alt+Suppr', () => {
  it('se fait aussi avec Fin, jamais sans les deux autres touches', () => {
    const keys = { ctrlKey: true, altKey: true };
    expect(isSecurityKeys({ ...keys, key: 'Delete' })).toBe(true);
    expect(isSecurityKeys({ ...keys, key: 'End' })).toBe(true);
    expect(isSecurityKeys({ ...keys, altKey: false, key: 'End' })).toBe(false);
    expect(isSecurityKeys({ ...keys, key: 'e' })).toBe(false);
  });
});
