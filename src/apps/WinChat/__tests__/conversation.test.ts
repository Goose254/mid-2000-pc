import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LINK } from '@/common/network/link';
import * as wire from '@/common/network/wire';
import { useAppsStore } from '@/common/stores/appsStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { writeStored } from '@/common/utils/storage';
import { answer, dial, handleChat, hangUp, sendText, useChatSettingsStore, useChatStore } from '../conversation';

const state = () => useChatStore.getState();
let sent: ReturnType<typeof vi.spyOn>;
const actions = () => sent.mock.calls.map((call: unknown[]) => (call[0] as { action: string }).action);

beforeEach(() => {
  vi.useFakeTimers();
  const storage: Record<string, string> = {};
  const localStorage = Object.defineProperties(storage, {
    getItem: { value: (key: string) => storage[key] ?? null },
    setItem: { value: (key: string, value: string) => { storage[key] = value; } },
    removeItem: { value: (key: string) => { delete storage[key]; } },
  });
  vi.stubGlobal('window', { localStorage });
  writeStored(LINK.power, { power: 'up', since: 0, userName: null }, 'salon');
  useChatSettingsStore.getState().change({ hasSound: false });
  useChatStore.setState({ phase: 'idle', peer: '', mine: '', theirs: null, status: null });
  useUsersStore.setState(({ users }) => ({ currentUserId: users[0].id }));
  useAppsStore.setState({ openApp: async () => null });
  sent = vi.spyOn(wire, 'send').mockImplementation(() => undefined);
});

afterEach(() => {
  useUsersStore.setState({ currentUserId: null });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('appel', () => {
  it('sonne jusqu’à ce que l’autre décroche, puis chaque lettre part', () => {
    dial('\\\\salon');
    expect(state()).toMatchObject({ phase: 'calling', peer: 'SALON', status: 'calling' });
    vi.advanceTimersByTime(3000);
    expect(actions()).toEqual(['ring', 'ring']);
    handleChat({ kind: 'chat', action: 'answer' });
    expect(state().phase).toBe('connected');
    sendText('Bonj');
    expect(sent).toHaveBeenLastCalledWith(expect.objectContaining({ action: 'text', content: expect.objectContaining({ text: 'Bonj' }) }));
    handleChat({ kind: 'chat', action: 'hangUp' });
    expect(state()).toMatchObject({ phase: 'idle', status: 'otherHungUp', mine: 'Bonj' });
  });

  it('s’arrête si personne ne répond, ou si l’ordinateur n’existe pas', () => {
    dial('SALON');
    vi.advanceTimersByTime(40_000);
    expect(state().status).toBe('noAnswer');
    expect(actions().at(-1)).toBe('hangUp');
    sent.mockClear();
    dial('CUISINE');
    vi.advanceTimersByTime(2000);
    expect(state().status).toBe('noConnection');
    expect(sent).not.toHaveBeenCalled();
    dial('SALON');
    hangUp();
    expect(state().status).toBe('abandoned');
  });
});

describe('appel reçu', () => {
  it('se décroche, et cesse de sonner si l’autre disparaît', () => {
    handleChat({ kind: 'chat', action: 'ring' });
    handleChat({ kind: 'chat', action: 'ring' });
    expect(state()).toMatchObject({ phase: 'called', peer: 'SALON' });
    answer();
    expect(state().phase).toBe('connected');
    const content = { text: 'coucou', font: useChatSettingsStore.getState().settings.font, color: '#ffffff' };
    handleChat({ kind: 'chat', action: 'text', content });
    expect(state().theirs?.text).toBe('coucou');
    hangUp();
    expect(state().status).toBe('hungUp');

    handleChat({ kind: 'chat', action: 'ring' });
    vi.advanceTimersByTime(20_000);
    expect(state()).toMatchObject({ phase: 'idle', status: 'otherHungUp' });
  });

  it('reste sans réponse quand personne n’a ouvert de session', () => {
    useUsersStore.setState({ currentUserId: null });
    handleChat({ kind: 'chat', action: 'ring' });
    expect(state().phase).toBe('idle');
  });
});
