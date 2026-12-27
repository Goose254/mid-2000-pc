import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '@/i18n';
import { computerOf, Message } from '@/apps/Mail/mailStore';
import { GUESTS } from '@/common/guests/guests';
import { setMachine } from '@/common/network/machine';
import { openMachines } from '@/common/network/presence';
import { FRIENDS } from '@/common/stores/contactsStore';
import { changeVisit } from '@/josette/visit';
import * as kevin from '@/kevin/visit';
import { listComputers, openComputer } from '../computers';

const createTab = (search: string) => ({
  closed: false,
  location: { origin: 'http://pc', pathname: '/', search, replace: vi.fn() },
  focus: vi.fn(),
  close: vi.fn(),
});
const open = vi.fn();
const states = (machines: Parameters<typeof listComputers>[0] = []) => Object.fromEntries(listComputers(machines).map(({ id, state }) => [id, state]));
const computer = (id: string, machines?: Parameters<typeof listComputers>[0]) => listComputers(machines ?? []).find((other) => other.id === id)!;

beforeEach(async () => {
  await i18n.changeLanguage('fr');
  open.mockReset();
  const values: Record<string, string> = {};
  const localStorage = { getItem: (key: string) => values[key] ?? null, setItem: (key: string, value: string) => void (values[key] = value) };
  vi.stubGlobal('window', { localStorage, open, opener: null, location: { origin: 'http://pc', pathname: '/', search: '' } });
});
afterEach(() => {
  setMachine('bureau');
  vi.unstubAllGlobals();
});

describe('ordinateurs de la maison', () => {
  it('dit ce que fait chacun', () => {
    expect(states()).toEqual({ bureau: 'here', salon: 'on', josette: 'off', kevin: 'off' });
    expect(states(['bureau', 'josette'])).toEqual({ bureau: 'here', salon: 'on', josette: 'open', kevin: 'off' });
    changeVisit({ isHere: false });
    expect(states().josette).toBe('gone');
    setMachine('salon');
    expect(states()).toMatchObject({ bureau: 'off', salon: 'here' });
  });

  it('reconnaît les ordinateurs ouverts à leur verrou', async () => {
    vi.stubGlobal('navigator', { locks: { query: async () => ({ held: [{ name: 'mid-2000-pc:salon' }, { name: 'autre' }] }) } });
    expect(await openMachines()).toEqual(['salon']);
    vi.stubGlobal('navigator', {});
    expect(await openMachines()).toEqual([]);
  });

  it('ouvre un onglet, puis y revient', async () => {
    const tab = createTab('?pc=salon');
    open.mockReturnValue(tab);
    expect(await openComputer(computer('salon'))).toBe('opened');
    expect(open).toHaveBeenCalledWith('http://pc/?pc=salon', '_blank');
    expect(await openComputer(computer('salon', ['salon']))).toBe('shown');
    expect(tab.focus).toHaveBeenCalledOnce();
    tab.closed = true;
    expect(await openComputer(computer('salon', ['salon']))).toBe('elsewhere');
    expect(open).toHaveBeenCalledOnce();
  });

  it('revient à l’onglet qui a ouvert celui-ci', async () => {
    setMachine('salon');
    const opener = createTab('');
    Object.assign(window, { opener });
    expect(await openComputer(computer('bureau', ['bureau']))).toBe('shown');
    expect(opener.focus).toHaveBeenCalledOnce();
  });

  it('remplace l’onglet d’une visite finie quand une autre commence', async () => {
    const prepare = vi.spyOn(GUESTS.kevin, 'prepare').mockResolvedValue('ready');
    const [former, next] = ['?pc=kevin', ''].map((search) => ({ ...createTab(search), document: { title: '', documentElement: { style: {} } } }));
    open.mockReturnValueOnce(former).mockReturnValueOnce(next);
    kevin.changeVisit({ isHere: true, isPrepared: true });
    expect(await openComputer(computer('kevin'))).toBe('opened');
    // Kévin est privé d'ordinateur, puis redonne sa place.
    kevin.changeVisit({ isHere: false, isPrepared: false });
    expect(await openComputer(computer('kevin', ['kevin']))).toBe('shown');
    kevin.comeAgain();
    expect(await openComputer(computer('kevin', ['kevin']))).toBe('opened');
    expect(former.close).toHaveBeenCalledOnce();
    expect(prepare).toHaveBeenCalledOnce();
    expect(next.location.replace).toHaveBeenCalledWith('http://pc/?pc=kevin');
  });

  it('prévient quand le navigateur refuse', async () => {
    open.mockReturnValue(null);
    expect(await openComputer(computer('salon'))).toBe('blocked');
  });
});

describe('lettre de Mamie Josette', () => {
  const message = (changes: Partial<Message>) => ({ from: FRIENDS.josette, folder: 'inbox', subject: 'Bonjour', ...changes }) as Message;

  it('mène à son ordinateur, même reçue avant que le bouton existe', () => {
    expect(computerOf(message({ isAboutComputer: true }))).toBe('josette');
    expect(computerOf(message({ subject: 'MON ORDINATEUR' }))).toBe('josette');
    expect(computerOf(message({}))).toBeNull();
    expect(computerOf(message({ subject: 'MON ORDINATEUR', folder: 'sent' }))).toBeNull();
  });
});
