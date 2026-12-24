import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { shutdown, net, parseShutdown } from '@/apps/CommandPrompt/networkTools';
import { splitArguments } from '@/apps/CommandPrompt/shellPaths';
import { useComputerStore } from '../../stores/computerStore';
import { useNetworkStore } from '../../stores/networkStore';
import { useServicesStore } from '../../stores/servicesStore';
import { useUsersStore } from '../../stores/usersStore';
import { readStored, writeStored } from '../../utils/storage';
import { checkAccount, findHost, hostInfo, visibleHosts } from '../hosts';
import { LINK } from '../link';
import { machineStorage, setMachine } from '../machine';
import { effectivePower, powerOf, readShutdown } from '../power';

/** `localStorage` partagé par les deux ordinateurs ; ses clés en sont les propriétés, comme en vrai. */
const createStorage = () =>
  Object.defineProperties({} as Record<string, string>, {
    getItem: { value(this: Record<string, string>, key: string) { return this[key] ?? null; } },
    setItem: { value(this: Record<string, string>, key: string, value: string) { this[key] = value; } },
    removeItem: { value(this: Record<string, string>, key: string) { delete this[key]; } },
  });

const send = (line: string) => net(splitArguments(line), line);
const stop = (line: string) => shutdown(splitArguments(line));
const inbox = () => Object.keys(machineStorage.entries('salon')).filter((key) => key.startsWith(LINK.message));

beforeEach(async () => {
  await i18n.changeLanguage('fr');
  vi.stubGlobal('window', { localStorage: createStorage() });
  // Le compte d'origine porte le nom donné par la langue du premier lancement.
  useUsersStore.setState(({ users: [user] }) => ({ users: [{ ...user, name: 'Utilisateur' }], currentUserId: user.id }));
});

afterEach(() => {
  setMachine('bureau');
  useComputerStore.setState({ name: 'PC-2005' });
  useNetworkStore.setState((state) => ({ settings: { ...state.settings, isLanEnabled: true } }));
  useServicesStore.setState((state) => ({ settings: { ...state.settings, states: {} } }));
  vi.unstubAllGlobals();
});

describe('stockage de chaque ordinateur', () => {
  it('ne se mélange pas à celui de l’autre', () => {
    writeStored('réglage', 1);
    writeStored('réglage', 2, 'salon');
    expect(readStored('réglage')).toBe(1);
    expect(machineStorage.entries()).toEqual({ réglage: '1' });
    setMachine('salon');
    expect(readStored('réglage')).toBe(2);
    expect(machineStorage.entries()).toEqual({ réglage: '2' });
  });
});

describe('état de l’autre ordinateur', () => {
  const up = { power: 'up', since: 0, userName: null } as const;
  const pending = { deadline: 100_000, comment: '', by: '', isForced: false };

  it('se déduit de son écran', () => {
    expect(['bios', 'dos', 'desktop', 'logon', 'poweroff'].map((stage) => powerOf(stage as never))).toEqual(['booting', 'busy', 'up', 'up', 'off']);
  });

  it('avance même sans page ouverte : un arrêt programmé a lieu, un démarrage se termine', () => {
    expect(effectivePower(up, { ...pending, action: 'shutdown' }, 99_000)).toBe('up');
    expect(effectivePower(up, { ...pending, action: 'shutdown' }, 200_000)).toBe('off');
    expect(effectivePower(up, { ...pending, action: 'restart' }, 110_000)).toBe('booting');
    expect(effectivePower(up, { ...pending, action: 'restart' }, 200_000)).toBe('up');
    expect(effectivePower({ power: 'booting', since: 0, userName: null }, null, 60_000)).toBe('up');
  });

  it('SALON répond sans avoir jamais été ouvert ; un ordinateur éteint disparaît', () => {
    expect(visibleHosts().map(({ name }) => name)).toEqual(['PC-2005', 'SALON']);
    writeStored(LINK.power, { power: 'off', since: 0, userName: null }, 'salon');
    expect(visibleHosts().map(({ name }) => name)).toEqual(['PC-2005']);
  });

  it('se trouve par son nom, même changé, ou par son adresse', () => {
    writeStored('mid-2000-pc-computer-v1', { name: 'CUISINE' }, 'salon');
    expect(findHost('\\\\cuisine')?.id).toBe('salon');
    expect(findHost('192.168.1.11')?.name).toBe('CUISINE');
    expect(findHost('SALON')).toBeNull();
  });

  it('ouvre une session avec un compte à lui', () => {
    writeStored('mid-2000-pc-users-v1', { users: [{ name: 'Nadia', password: 'thé', isAdmin: false }] }, 'salon');
    const salon = hostInfo('salon');
    expect(checkAccount(salon, 'nadia', 'thé')?.name).toBe('Nadia');
    expect(checkAccount(salon, 'nadia', 'Thé')).toBeNull();
    expect(checkAccount(salon, 'Utilisateur', '')).toBeNull();
  });
});

describe('net', () => {
  it('dépose le message chez l’autre', () => {
    expect(send('send SALON "à table"').text).toBe('Le message a été envoyé à SALON.');
    expect(readStored(inbox()[0], 'salon')).toMatchObject({ from: 'PC-2005', to: 'SALON', text: 'à table' });
    expect(send('send * tout le monde').text).toContain('tous les utilisateurs');
    expect(inbox()).toHaveLength(2);
  });

  it('échoue si personne n’écoute', () => {
    expect(send('send PC-2005 moi')).toMatchObject({ failed: true, text: expect.stringContaining('NET HELPMSG 2273') });
    useNetworkStore.setState((state) => ({ settings: { ...state.settings, isLanEnabled: false } }));
    expect(send('send SALON allô').failed).toBe(true);
    expect(inbox()).toHaveLength(0);
  });

  it('démarre un service, sauf s’il est désactivé', () => {
    expect(send('start Messenger').text).toContain("L'erreur système 1058");
    useServicesStore.setState((state) => ({ settings: { ...state.settings, states: { Messenger: { startup: 'manual', isRunning: false } } } }));
    expect(send('start "Affichage des messages"').timed).toHaveLength(2);
    expect(send('send PC-2005 moi').failed).toBeUndefined();
    expect(send('start Messenger').text).toContain('déjà été démarré');
    expect(send('start inconnu').text).toContain('2185');
  });
});

describe('shutdown', () => {
  it('comprend ses options', () => {
    expect(parseShutdown(['-s', '-m', '\\\\SALON', '-t', '60', '-c', 'Au lit', '-f'])).toEqual({ action: 's', target: '\\\\SALON', delay: 60, comment: 'Au lit', isForced: true });
    expect(parseShutdown(['/r'])).toMatchObject({ action: 'r', delay: 30 });
    for (const wrong of [[], ['-t', '5'], ['-s', '-t', 'tôt'], ['-s', '-t'], ['-l', '-m', 'SALON'], ['-s', '-r'], ['-x']]) expect(parseShutdown(wrong)).toBeNull();
  });

  it('programme l’arrêt de SALON, un seul à la fois, et l’annule', () => {
    expect(stop('-s -m \\\\SALON -t 60 -c "Il est tard"')).toEqual({});
    expect(readShutdown('salon')).toMatchObject({ action: 'shutdown', comment: 'Il est tard', by: 'PC-2005\\Utilisateur' });
    expect(readShutdown()).toBeNull();
    expect(stop('-r -m SALON').text).toBe('SALON: Un arrêt système est en cours.(1115)');
    expect(stop('-a -m SALON')).toEqual({});
    expect(readShutdown('salon')).toBeNull();
    expect(stop('-a -m SALON').text).toContain('(1116)');
  });

  it('se heurte aux droits et au réseau', () => {
    writeStored('mid-2000-pc-users-v1', { users: [{ name: 'Utilisateur', password: 'x', isAdmin: true }] }, 'salon');
    expect(stop('-s -m SALON').text).toBe('SALON: Accès refusé.(5)');
    expect(stop('-s -m GRENIER').text).toBe("GRENIER: Le chemin réseau n'a pas été trouvé.(53)");
    // L'Édition familiale ne se laisse pas arrêter d'ailleurs.
    setMachine('salon');
    useComputerStore.setState({ name: 'SALON' });
    writeStored(LINK.power, { power: 'up', since: 0, userName: null }, 'bureau');
    expect(stop('-s -m PC-2005').text).toContain('(5)');
  });
});
