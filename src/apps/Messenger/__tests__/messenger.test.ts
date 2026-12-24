import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { FRIENDS, Friend } from '@/common/stores/contactsStore';
import { parseMessage, topicOf } from '../conversation';
import { homePageUrl } from '@/apps/HomePage/address';
import { useTriedStore } from '@/common/tips/triedStore';
import { hearFrom, useMessengerStore } from '../messengerStore';

const TOPICS = ['greeting', 'how', 'bye', 'laugh', 'game', 'computer', 'question', 'chat1', 'chat2', 'chat3', 'chat4', 'page'];

describe('conversation', () => {
  it('reconnaît le sujet d’un message', () => {
    expect(topicOf('Salut !', 0)).toBe('greeting');
    expect(topicOf('ça va ?', 0)).toBe('how');
    expect(topicOf('hi, how are you?', 0)).toBe('how');
    expect(topicOf('a+', 0)).toBe('bye');
    expect(topicOf('MDR', 0)).toBe('laugh');
    expect(topicOf('mon pc a un bug', 0)).toBe('computer');
    expect(topicOf('tu viens dimanche ?', 0)).toBe('question');
    expect(topicOf('je mange une pomme', 5)).toBe('chat2');
  });

  it('chaque ami a une réponse à tout', () => {
    for (const friend of Object.keys(FRIENDS) as Friend[]) for (const topic of TOPICS) expect(i18n.exists(`Messenger:reply.${friend}.${topic}`), `${friend}.${topic}`).toBe(true);
  });

  it('découpe les émoticônes', () => {
    expect(parseMessage('ok :) (Y)')).toEqual(['ok ', { emoticon: 'smile', code: ':)' }, ' ', { emoticon: 'yes', code: '(Y)' }]);
  });
});

describe('Windows Messenger', () => {
  const store = useMessengerStore.getState;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { setTimeout, clearTimeout, dispatchEvent: () => true });
    store().signOut();
    store().signIn();
    vi.advanceTimersByTime(2000);
  });
  afterEach(() => {
    store().signOut();
    vi.unstubAllGlobals();
  });

  it('un ami à qui on donne sa page perso va la voir', () => {
    useTriedStore.getState().change({ guests: [] });
    store().send('kevin', `viens voir ${homePageUrl()}`);
    expect(useTriedStore.getState().settings.guests).toEqual([]);
    vi.advanceTimersByTime(9000);
    expect(useTriedStore.getState().settings.guests).toEqual(['kevin']);
    expect(store().conversations.kevin?.lines[1].text).toBe(i18n.t('Messenger:reply.kevin.page'));
  });

  it('un ami ne parle le premier que si tout le monde est là', () => {
    hearFrom('josette', 'million');
    hearFrom('kevin', 'overtaken');
    vi.advanceTimersByTime(9000);
    expect(store().conversations.josette).toBeUndefined();
    expect(store().conversations.kevin?.lines).toHaveLength(1);
    store().signOut();
    hearFrom('kevin', 'overtaken');
    vi.advanceTimersByTime(9000);
    expect(store().conversations.kevin).toBeUndefined();
  });

  it('un ami en ligne écrit, puis répond', () => {
    expect(store().status).toBe('online');
    store().send('kevin', 'salut');
    vi.advanceTimersByTime(1000);
    expect(store().conversations.kevin?.isTyping).toBe(true);
    vi.advanceTimersByTime(7000);
    expect(store().conversations.kevin?.lines.map(({ from }) => from)).toEqual(['me', 'kevin']);
    expect(store().toast?.friend).toBe('kevin');
  });

  it('un message à un ami hors connexion n’arrive pas ; plus tard il se connecte', () => {
    store().send('josette', 'bonjour');
    expect(store().conversations.josette?.lines.map(({ from }) => from)).toEqual(['me', 'system']);
    vi.advanceTimersByTime(100_000);
    expect(store().presence.josette).toBe('online');
  });

  it('se déconnecter arrête tout', () => {
    store().send('kevin', 'salut');
    store().signOut();
    vi.advanceTimersByTime(200_000);
    expect(store().conversations).toEqual({});
    expect(store().toast).toBeNull();
  });
});
