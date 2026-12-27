import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/i18n';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { seedMailbox, sendAndReceive, storeDraft, useMailStore } from '@/apps/Mail/mailStore';
import { unreadCount } from '@/apps/Mail/unread';
import { ALERT_WALLPAPER, BARS, JUNK, nativeId } from '@/apps/Junk/catalog';
import { applySnapshot, Settings, Snapshot } from '@/apps/SystemRestore/restore';
import { useCustomRegistry } from '@/apps/SystemTools/registry';
import { startupItems } from '@/apps/SystemTools/startupItems';
import { DEVICES, useDevicesStore } from '@/common/stores/devicesStore';
import { canRollBack, rollBackDriver } from '@/common/drivers/install';
import { FsFolderNode, useFsStore } from '@/common/fs';
import { useSoundStore } from '@/common/sound/soundStore';
import { FRIENDS } from '@/common/stores/contactsStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useInputStore } from '@/common/stores/inputStore';
import { useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { useServicesStore } from '@/common/stores/servicesStore';
import { useStartupStore } from '@/common/stores/startupStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { filesIn } from '@/common/guests/disk';
import { photoIn, PHOTOS } from '../photos';
import { HIDING_PLACE, sickComputer } from '../prepare';
import { examine } from '../verdict';
import { changeVisit, giveBack, readVisit } from '../visit';

const NOW = Date.UTC(2006, 2, 5, 15);
const storage = () => {
  const values: Record<string, string> = {};
  return Object.defineProperties(values, {
    getItem: { value: (key: string) => values[key] ?? null },
    setItem: { value: (key: string, value: string) => void (values[key] = value) },
    removeItem: { value: (key: string) => void delete values[key] },
  });
};

const STORES: Record<string, { getState: () => { settings: object }; setState: (state: never) => void }> = { devices: useDevicesStore, programs: useInstalledProgramsStore, registry: useCustomRegistry, sound: useSoundStore, services: useServicesStore, input: useInputStore, display: useDisplayStore };
const defaults = Object.fromEntries(Object.entries(STORES).map(([name, store]) => [name, store.getState().settings]));

/** L'état de son ordinateur, comme s'il venait de s'allumer. */
const turnOn = (root: FsFolderNode, stored: Settings) => {
  const read = (name: string) => JSON.parse(stored[`mid-2000-pc-${name}-v1`] ?? '{}');
  useFsStore.setState({ root, media: [] });
  Object.entries(STORES).forEach(([name, store]) => store.setState({ settings: { ...defaults[name], ...read(name) } } as never));
  useWebStore.setState(read('browser'));
  useUsersStore.setState(read('users'));
  useStartupStore.setState({ settings: { disabled: [] } });
};

beforeAll(() => i18n.changeLanguage('fr'));
beforeEach(() => {
  vi.stubGlobal('window', { localStorage: storage() });
  const { disk, settings } = sickComputer(NOW);
  turnOn(disk.root, settings);
});

/** Répare tout sauf ce qui est nommé, comme on le ferait à la main. */
const repairAll = () => {
  const fs = useFsStore.getState();
  rollBackDriver(DEVICES.find(({ id }) => id === 'gpu')!);
  useInstalledProgramsStore.getState().change({ programs: useInstalledProgramsStore.getState().settings.programs.filter(({ id }) => id === nativeId('oiseau')) });
  for (const id of ['promo', 'titan', 'service'] as const) fs.deletePermanently(JUNK[id].exe);
  useWebStore.setState({ homePage: 'http://www.toile2000.pc/' });
  fs.readDir(HIDING_PLACE).forEach(({ path }) => fs.move(path, 'C:\\Mes documents\\Mes images'));
  useSoundStore.getState().change({ isMuted: false });
  useServicesStore.getState().change({ states: {} });
  useInputStore.getState().change({ pointerTrails: 0 });
  useDisplayStore.getState().change({ wallpaper: 'bliss' });
};

describe('ordinateur de Mamie Josette', () => {
  it('arrive avec tout ce que Kévin y a fait', () => {
    expect(examine().troubles).toEqual(['noBoot', 'titan', 'ads', 'bars', 'home', 'photos', 'sound', 'printer', 'wallpaper', 'trails']);
    expect(startupItems().map(({ name, location }) => [name, location.slice(0, 4)])).toEqual([
      ['AntiVirus Titan 2006', 'Star'],
      ['NvCplDaemon', 'HKLM'],
      ['chtsrv', 'HKLM'],
      ['ctfmon', 'HKCU'],
      ['ConfortWeb', 'HKCU'],
      ['Oiseau', 'HKCU'],
    ]);
    expect(canRollBack(DEVICES.find(({ id }) => id === 'gpu')!)).toBe(true);
  });

  it('garde les six photos dans un dossier caché', () => {
    const photos = filesIn(useFsStore.getState().root).filter(({ file }) => photoIn(file.dataUrl));
    expect(photos.map(({ file }) => photoIn(file.dataUrl))).toEqual([...PHOTOS]);
    expect(photos.every(({ isHidden, path }) => isHidden && path.startsWith(HIDING_PLACE))).toBe(true);
  });

  it('réparé à la main, ne laisse rien à redire', () => {
    repairAll();
    expect(examine().troubles).toEqual([]);
  });

  it('remis à l’avant-veille, retrouve son pilote mais perd l’oiseau, et pas les photos ni la page de démarrage', () => {
    const { disk, settings } = sickComputer(NOW);
    const snapshot = JSON.parse(settings['mid-2000-pc-restore-point-1']) as Snapshot;
    const { files, removed, settings: former } = applySnapshot(snapshot, settings, disk.root);
    const kept = Object.fromEntries(Object.entries(settings).filter(([key]) => !removed.includes(key)));
    turnOn(files, { ...kept, ...former });
    expect(examine().troubles).toEqual(['home', 'photos', 'bird']);
  });

  it('des photos effacées ne se retrouvent plus : son grand-père avait un CD', () => {
    repairAll();
    useFsStore.getState().deletePermanently('C:\\Mes documents\\Mes images\\MINOU ET MON POUCE.jpg');
    expect(examine().troubles).toEqual(['photosLost']);
  });

  it('décocher les programmes dans msconfig suffit à les faire taire', () => {
    useStartupStore.setState({ settings: { disabled: startupItems().filter(({ name }) => name !== 'Oiseau').map(({ id }) => id) } });
    const { troubles } = examine();
    expect(troubles).not.toContain('titan');
    expect(troubles).not.toContain('ads');
    expect(troubles).not.toContain('bird');
  });

  it('ses barres d’outils partent avec leur programme', () => {
    BARS.forEach((bar) => useFsStore.getState().deletePermanently(JUNK[bar].exe));
    expect(examine().troubles).not.toContain('bars');
  });

  it('le fond d’écran du faux antivirus est une image du disque', () => {
    expect(useFsStore.getState().readImage(ALERT_WALLPAPER)).toContain('ATTENTION');
  });
});

describe('ses lettres', () => {
  const inbox = () => useMailStore.getState().settings.messages.filter(({ from, folder }) => folder === 'inbox' && from === FRIENDS.josette);

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    useMailStore.getState().change({ messages: [], coming: [], isSeeded: true, hasPageNews: true, hasFloppyNews: true });
  });

  it('annoncent son ordinateur, une seule fois', () => {
    // Celle de Kévin attend aussi.
    expect(unreadCount()).toBe(2);
    seedMailbox();
    seedMailbox();
    expect(inbox().map(({ subject }) => subject)).toEqual(['MON ORDINATEUR']);
    expect(unreadCount()).toBe(2);
  });

  it('une adresse en « .pc » ne parle pas de son ordinateur', () => {
    changeVisit({ letters: [] });
    storeDraft({ to: FRIENDS.josette, cc: '', subject: 'Bonjour', body: 'Va voir www.telecharge.pc/jeux !', attachments: [] }, 'outbox');
    sendAndReceive();
    vi.advanceTimersByTime(200_000);
    sendAndReceive();
    expect(inbox()[0].from).toBe(FRIENDS.josette);
    expect(inbox()[0].body).not.toContain('À CÔTÉ DE TON BUREAU');
  });

  it('racontent ce qui ne va pas, et l’ordinateur revient', () => {
    changeVisit({ letters: [], isPrepared: true });
    giveBack({ troubles: ['titan', 'sound'] }, NOW);
    expect(readVisit()).toMatchObject({ isHere: true, isPrepared: true });
    seedMailbox();
    expect(inbox()).toEqual([]);
    vi.advanceTimersByTime(61_000);
    sendAndReceive();
    expect(inbox()[0].body).toMatch(/ENCORE UN PEU MALADE[\s\S]*49,90 €[\s\S]*AUCUN BRUIT[\s\S]*DANS LA VOITURE/);
  });

  it('remercient quand tout marche, puis Kévin repasse', () => {
    changeVisit({ letters: [], isPrepared: true });
    giveBack({ troubles: [] }, NOW);
    expect(readVisit()).toMatchObject({ isHere: false, isPrepared: false });
    vi.advanceTimersByTime(61_000);
    seedMailbox();
    expect(inbox()[0]).toMatchObject({ subject: 'IL MARCHE !!!', attachments: [{ name: 'MINOU TE REMERCIE.jpg' }, { name: 'TARTE AUX PRUNES.txt' }] });
    storeDraft({ to: FRIENDS.josette, cc: '', subject: 'Ton ordinateur', body: 'Il va bien ?', attachments: [] }, 'outbox');
    sendAndReceive();
    vi.advanceTimersByTime(200_000);
    sendAndReceive();
    expect(inbox()[0].body).toContain('KÉVIN EST REVENU');
    expect(readVisit().isHere).toBe(true);
  });
});
