/** La communication de « Conversation » : un appel, puis deux textes que chacun voit s'écrire. */
import { create } from 'zustand';
import { findHost, hostInfo, isReachable } from '@/common/network/hosts';
import { currentMachine, otherMachine } from '@/common/network/machine';
import { receive, send, WireMessage } from '@/common/network/wire';
import { onSessionReset } from '@/common/session';
import { playFile, soundFile } from '@/common/sound/playSound';
import { useAppsStore } from '@/common/stores/appsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { DEFAULT_FONT, NotepadFont } from '@/apps/Notepad/font';

export interface ChatSettings {
  /** Les deux textes l'un au-dessus de l'autre, ou côte à côte. */
  isStacked: boolean;
  /** Le texte du correspondant prend la police et la couleur d'ici. */
  usesLocalFont: boolean;
  font: NotepadFont;
  color: string;
  showsToolbar: boolean;
  showsStatusBar: boolean;
  hasSound: boolean;
}

export const useChatSettingsStore = createSettingsStore<ChatSettings>('mid-2000-pc-winchat-v1', {
  isStacked: true,
  usesLocalFont: false,
  font: { ...DEFAULT_FONT, family: 'Tahoma', size: 8 },
  color: '#ffffff',
  showsToolbar: true,
  showsStatusBar: true,
  hasSound: true,
});

/** Texte d'un correspondant, avec sa police et sa couleur de fond. */
export type ChatText = Pick<ChatSettings, 'font' | 'color'> & { text: string };

export type ChatStatus = 'calling' | 'called' | 'connected' | 'noAnswer' | 'noConnection' | 'hungUp' | 'otherHungUp' | 'abandoned';

interface ChatState {
  phase: 'idle' | 'calling' | 'called' | 'connected';
  peer: string;
  mine: string;
  theirs: ChatText | null;
  status: ChatStatus | null;
}

export const useChatStore = create<ChatState>(() => ({ phase: 'idle', peer: '', mine: '', theirs: null, status: null }));

/** Une sonnerie ; l'appel est répété avec elle, pour un ordinateur qui s'ouvrirait entre-temps. */
const RING_MS = 3000;
const MAX_RINGS = 10;
/** Sans nouvelle de celui qui appelait, le téléphone cesse de sonner. */
const LOST_MS = 3 * RING_MS;
/** Le temps de s'apercevoir que personne ne porte ce nom. */
const SEARCH_MS = 1500;

let timer: ReturnType<typeof setTimeout> | undefined;
let ringingUntil = 0;

const ring = (sound: 'ring-in-classic' | 'ring-out-classic'): void => {
  const source = soundFile(sound);
  if (source && useChatSettingsStore.getState().settings.hasSound) playFile(source);
};

const end = (status: ChatStatus): void => {
  clearTimeout(timer);
  useChatStore.setState({ phase: 'idle', status });
};

const connect = (): void => {
  clearTimeout(timer);
  useChatStore.setState({ phase: 'connected', status: 'connected', mine: '', theirs: null });
  tried('winchat');
  sendText('');
};

/** Numérote : l'autre ordinateur sonne jusqu'à ce qu'on y décroche. */
export const dial = (name: string): void => {
  if (useChatStore.getState().phase !== 'idle') return;
  const host = findHost(name);
  const peer = host?.name ?? name.trim().replace(/^\\\\/, '').toUpperCase();
  useChatStore.setState({ phase: 'calling', peer, status: 'calling' });
  if (!host || host.id === currentMachine() || !isReachable(host)) {
    timer = setTimeout(() => end('noConnection'), SEARCH_MS);
    return;
  }
  const call = (count: number): void => {
    if (count > MAX_RINGS) {
      send({ kind: 'chat', action: 'hangUp' });
      end('noAnswer');
      return;
    }
    send({ kind: 'chat', action: 'ring' });
    ring('ring-out-classic');
    timer = setTimeout(() => call(count + 1), RING_MS);
  };
  call(1);
};

export const answer = (): void => {
  if (useChatStore.getState().phase !== 'called') return;
  send({ kind: 'chat', action: 'answer' });
  connect();
};

export const hangUp = (): void => {
  const { phase } = useChatStore.getState();
  if (phase === 'idle') return;
  send({ kind: 'chat', action: 'hangUp' });
  end(phase === 'calling' ? 'abandoned' : 'hungUp');
};

/** Chaque lettre part aussitôt, fautes de frappe comprises. */
export const sendText = (text: string): void => {
  const { font, color } = useChatSettingsStore.getState().settings;
  useChatStore.setState({ mine: text });
  if (useChatStore.getState().phase === 'connected') send({ kind: 'chat', action: 'text', content: { text, font, color } });
};

const ringHere = (): void => {
  const { instances, openApp } = useAppsStore.getState();
  useChatStore.setState({ phase: 'called', peer: hostInfo(otherMachine()).name, status: 'called' });
  const sound = (): void => {
    if (Date.now() > ringingUntil) {
      end('otherHungUp');
      return;
    }
    ring('ring-in-classic');
    timer = setTimeout(sound, RING_MS);
  };
  sound();
  // Fermée, la fenêtre s'ouvre réduite dans la barre des tâches.
  if (instances.some(({ appId }) => appId === 'winchat.exe')) return;
  void openApp('winchat.exe').then((pid) => pid && useWindowsStore.getState().toggleMinimizeWindow(getWindowIdForInstance(pid), true));
};

export const handleChat = (message: Extract<WireMessage, { kind: 'chat' }>): void => {
  const { phase } = useChatStore.getState();
  if (message.action === 'ring') {
    // Personne n'est là pour décrocher sur l'écran d'accueil.
    if (useUsersStore.getState().currentUserId === null) return;
    ringingUntil = Date.now() + LOST_MS;
    // Les deux s'appellent à la fois : ils se sont trouvés.
    if (phase === 'calling') {
      send({ kind: 'chat', action: 'answer' });
      connect();
    } else if (phase === 'idle') ringHere();
  } else if (message.action === 'answer') {
    if (phase === 'calling') connect();
  } else if (message.action === 'hangUp') {
    if (phase !== 'idle') end('otherHungUp');
  } else if (message.action === 'text' && phase === 'connected') useChatStore.setState({ theirs: message.content });
};

/** Écoute les appels, que la fenêtre soit ouverte ou non. */
export const awaitCalls = (): void => {
  receive('chat', handleChat);
  onSessionReset(hangUp);
  window.addEventListener('pagehide', hangUp);
};
