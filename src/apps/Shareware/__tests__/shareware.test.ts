import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/i18n';
import { fetchPage } from '@/apps/InternetExplorer/sites';
import { programDownload } from '@/apps/Programs/downloads';
import { programAt } from '@/apps/Programs/exe/programFile';
import { bytesOf } from '@/apps/Programs/exe/binary';
import { parseProgram, ProgramFile } from '@/apps/Programs/exe/format';
import { prepareInstallation, uninstall } from '@/apps/Programs/setup/install';
import { useFsStore } from '@/common/fs';
import { useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { useLayersStore } from '@/common/stores/layersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { isShareware, SHAREWARE, SharewareId, sharewareOf } from '../catalog';
import { grantLicence, hasLicence, unlockFromAddress, useLicencesStore } from '../licences';
import type { NativeControl, NativeProgram } from '../native';
import { licenceValues } from '../page';
import { setupOf } from '../packages';
import { loadNative, TRIAL_MS } from '../run';

/** Un programme qui ne fait rien, à la place de Pixel. */
const fake = vi.hoisted(() => {
  const control = { stop: vi.fn(), show: vi.fn() };
  return { ...control, start: vi.fn((): NativeControl => control) };
});
vi.mock('../pixel/main.tsx', () => ({ default: { start: fake.start, staysInTray: true } satisfies NativeProgram }));

const HERE = resolve(process.cwd(), 'src/apps/Shareware');
const DESKTOP = 'C:\\WINDOWS\\Temp';
const fs = () => useFsStore.getState();
const licences = () => useLicencesStore.getState();

/** Télécharge un programme et rend son chemin. */
const download = async (id: SharewareId): Promise<string> => {
  const offer = programDownload('www.essayez-moi.pc', `/fichiers/${sharewareOf(id).file}`)!;
  const { content, dataUrl } = await offer.load!();
  const path = `${DESKTOP}\\${offer.name}`;
  fs().writeFile(path, content, dataUrl);
  return path;
};

const paths = (folder = 'C:\\'): string[] => fs().readDir(folder).flatMap(({ path, type }) => (type === 'folder' ? [path, ...paths(path)] : [path]));

beforeEach(() => {
  fs().reset();
  useInstalledProgramsStore.getState().change({ programs: [] });
  licences().change({ owned: [], unlocksAll: false });
});

describe.each(SHAREWARE)('$file', ({ id, version, size }) => {
  it('est un vrai fichier, de la taille annoncée', async () => {
    const path = await download(id);
    const { exe, setup } = await setupOf(id);
    expect(fs().stat(path)?.size).toBe(size);
    const file = programAt(path)!;
    expect(file).toMatchObject({ kind: setup ? 'setup' : 'program', about: { id, version, exe }, native: { id, size } });
    expect(file.icon).toMatch(/^data:image\/svg\+xml,%3Csvg/);
    for (const language of ['fr', 'en'] as const) {
      expect(file.about.description[language]).toBeTruthy();
      if (!file.setup) continue;
      expect(file.setup.licence[language]).toContain((await setupOf(id)).name[language]);
      // Le Bloc-notes et l'assistant montrent ces textes sans les couper.
      for (const text of [file.setup.licence[language], file.setup.readme[language]]) expect(Math.max(...text.split('\n').map((line) => line.length))).toBeLessThanOrEqual(80);
    }
  });

  it('s’installe, et se retire sans rien laisser', async () => {
    const path = await download(id);
    const file = programAt(path)!;
    if (!file.setup) return;
    const before = paths();
    const installation = prepareInstallation(path, file, { folder: `C:\\Program Files\\${file.setup.folder}`, hasDesktopIcon: true, hasStartMenu: true });
    installation.steps.forEach(({ run }) => run());
    const program = installation.finish();
    expect(fs().stat(program.exe)?.size).toBe(size);
    expect(programAt(program.exe)).toMatchObject({ kind: 'program', native: { id } });
    expect(uninstall(program)).toBe(true);
    expect(paths()).toEqual(before);
  });

  it('a son dossier, et sa fiche avec une photo sur Essayez-Moi, dans les deux langues', async () => {
    expect(readdirSync(`${HERE}/${id}`)).toEqual(expect.arrayContaining(['setup.ts', 'main.tsx']));
    for (const language of ['fr', 'en']) {
      await i18n.changeLanguage(language);
      const page = await fetchPage(`http://www.essayez-moi.pc/${id}`);
      const html = page.kind === 'html' ? page.html : '';
      expect(html).toContain(`http://www.essayez-moi.pc/fichiers/${sharewareOf(id).file}`);
      expect(html).toContain(`${Math.ceil(size / 1024)} ${language === 'fr' ? 'Ko' : 'KB'}`);
      expect(html).toMatch(/<img class="shot" src="[^"]+\.png/);
      expect(html).not.toMatch(/\{\{\w+\}\}/);
      const front = await fetchPage('http://www.essayez-moi.pc/');
      expect(front.kind === 'html' && front.html).toContain(`href="http://www.essayez-moi.pc/${id}"`);
    }
    await i18n.changeLanguage('fr');
  });
});

describe('licences', () => {
  it('se gagnent une par une, une seule fois', () => {
    grantLicence('pixel');
    grantLicence('pixel');
    expect(licences().settings.owned).toEqual(['pixel']);
    expect(['pixel', 'cube'].map((id) => hasLicence(id as SharewareId))).toEqual([true, false]);
  });

  it('« Tout débloquer » se coche et se décoche sur la page, sans reprendre ce qui est gagné', () => {
    grantLicence('pixel');
    expect(licenceValues(new URLSearchParams()).unlocksAll).toBe('');
    expect(licenceValues(new URLSearchParams('ok=1&tout=1')).unlocksAll).toBe(' checked');
    expect(SHAREWARE.every(({ id }) => hasLicence(id))).toBe(true);
    // Revenir sur la page n'y change rien ; valider la case vide, si.
    expect(licenceValues(new URLSearchParams()).unlocksAll).toBe(' checked');
    expect(licenceValues(new URLSearchParams('ok=1')).unlocksAll).toBe('');
    expect(SHAREWARE.filter(({ id }) => hasLicence(id)).map(({ id }) => id)).toEqual(['pixel']);
  });

  it('« ?tout=1 » dans l’adresse du site donne tout, puis s’efface de l’adresse', () => {
    const replaceState = vi.fn();
    vi.stubGlobal('window', { location: { href: 'https://exemple.test/?pc=salon&tout=1' }, history: { replaceState } });
    unlockFromAddress();
    vi.unstubAllGlobals();
    expect(licences().settings.unlocksAll).toBe(true);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/?pc=salon');
  });

  it('ne concernent que les programmes d’Essayez-Moi : rien de Windows ne dépend d’elles', () => {
    const users: string[] = [];
    const search = (folder: string) => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const path = `${folder}/${entry.name}`;
        if (entry.isDirectory()) search(path);
        else if (/\.tsx?$/.test(entry.name) && /from '[^']*(Shareware\/licences|\.\/licences)'/.test(readFileSync(path, 'utf8'))) users.push(path);
      }
    };
    search('src');
    expect(users.filter((path) => !/^src\/(apps\/(Shareware|HomePage)\/|start\.tsx$)/.test(path))).toEqual([]);
    expect(users).toContain('src/start.tsx');
  });

  it('coûtent de plus en plus cher', () => {
    const prices = SHAREWARE.map(({ price }) => price);
    expect(prices).toEqual([...prices].sort((one, other) => one - other));
    expect(isShareware('pixel') && !isShareware('notepad')).toBe(true);
  });
});

describe('essai d’une minute', () => {
  const PID = 'pid-essai';
  const OVER = `${PID}_over`;
  const { start, stop, show } = fake;
  const windowIds = () => useWindowsStore.getState().windows.map(({ id }) => id);
  const layerIds = () => useLayersStore.getState().layers.map(({ id }) => id);

  const launch = async () => {
    const path = await download('pixel');
    const file: ProgramFile = parseProgram(bytesOf(fs().node(path) as Parameters<typeof bytesOf>[0]))!;
    const run = await loadNative('pixel');
    return run && run(PID, file, { path });
  };

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    [start, stop, show].forEach((mock) => mock.mockClear());
    useWindowsStore.setState({ windows: [] });
    useLayersStore.setState({ layers: [] });
  });
  afterEach(() => vi.useRealTimers());

  it('s’arrête au bout d’une minute, se relance, et finit avec le programme', async () => {
    const program = (await launch())!;
    expect(layerIds()).toEqual([`${PID}-trial`]);
    vi.advanceTimersByTime(TRIAL_MS - 1000);
    expect(stop).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1500);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(layerIds()).toEqual([]);
    expect(windowIds()).toEqual([OVER]);
    // « Encore une minute ».
    const { props } = useWindowsStore.getState().windows[0].content as { props: { onAgain: () => void } };
    props.onAgain();
    expect(start).toHaveBeenCalledTimes(2);
    expect(windowIds()).toEqual([]);
    program.killInstance();
    expect(stop).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(TRIAL_MS * 2);
    expect(windowIds()).toEqual([]);
  });

  it('ne compte plus dès que la licence arrive', async () => {
    const program = (await launch())!;
    vi.advanceTimersByTime(20_000);
    grantLicence('pixel');
    expect(layerIds()).toEqual([]);
    expect(start).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(TRIAL_MS * 3);
    expect(stop).not.toHaveBeenCalled();
    program.killInstance();
  });

  it('repart tout seul si la licence arrive après la fin', async () => {
    const program = (await launch())!;
    vi.advanceTimersByTime(TRIAL_MS + 500);
    expect(windowIds()).toEqual([OVER]);
    licences().change({ unlocksAll: true });
    expect(start).toHaveBeenCalledTimes(2);
    expect(windowIds()).toEqual([]);
    program.killInstance();
  });

  it('ne lance qu’un exemplaire : le second se contente de montrer le premier', async () => {
    const program = (await launch())!;
    expect(await launch()).toBeNull();
    expect(show).toHaveBeenCalledTimes(1);
    program.killInstance();
    const again = (await launch())!;
    expect(start).toHaveBeenCalledTimes(2);
    again.killInstance();
  });

  it('refuse un programme inconnu', async () => {
    await expect(loadNative('notepad')).rejects.toThrow();
  });
});
