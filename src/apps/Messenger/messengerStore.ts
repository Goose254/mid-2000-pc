import { create } from 'zustand';
import i18n from '@/i18n';
import { mentionsHomePage } from '@/apps/HomePage/address';
import { currentMachine, isGuest } from '@/common/network/machine';
import { onSessionReset } from '@/common/session';
import { crackleBefore } from '@/common/machine';
import { playSound } from '@/common/sound/playSound';
import { Friend, FRIENDS } from '@/common/stores/contactsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { noteGuest, tried } from '@/common/tips/triedStore';
import { systemNow } from '@/common/utils/systemClock';
import { readVisit } from '@/josette/visit';
import { delaysOf, topicOf } from './conversation';

export const STATUSES = ['online', 'busy', 'brb', 'away', 'phone', 'lunch', 'invisible'] as const;
export type Status = (typeof STATUSES)[number] | 'offline';

export const useMessengerSettings = createSettingsStore<{ nickname: string | null; signsIn: boolean; blocked: Friend[] }>('mid-2000-pc-messenger-v1', {
  nickname: null,
  signsIn: false,
  blocked: [],
});

export interface Line {
  /** `system` : une information, en gris. */
  from: 'me' | 'system' | Friend;
  text: string;
  time: number;
}

interface Conversation {
  lines: Line[];
  isTyping: boolean;
  /** Messages déjà reçus de l'utilisateur. */
  count: number;
}

export interface Toast {
  friend: Friend;
  kind: 'online' | 'message';
  text: string;
}

interface MessengerState {
  /** `null` : pas connecté ; `connecting` : les deux bonshommes tournent. */
  status: Status | 'connecting' | null;
  presence: Record<Friend, Status>;
  conversations: Partial<Record<Friend, Conversation>>;
  toast: Toast | null;
  signIn: () => void;
  signOut: () => void;
  setStatus: (status: Status) => void;
  send: (friend: Friend, text: string) => void;
  /** L'ami envoie un message, après l'avoir tapé. */
  receive: (friend: Friend, key: string, onSent?: () => void) => void;
  closeToast: () => void;
}

const PRESENCE: Record<Friend, Status> = { kevin: 'online', sophie: 'online', julien: 'busy', josette: 'offline' };
const EMPTY: Conversation = { lines: [], isTyping: false, count: 0 };
const TOAST_MS = 7000;
/** Après la connexion, Sophie dit bonjour, puis Mamie Josette arrive. */
const SOPHIE_MS = 40_000;
const JOSETTE_MS = 95_000;

export const isFriend = (id: string): id is Friend => id in FRIENDS;

export const nicknameOf = (): string => {
  const { users, currentUserId } = useUsersStore.getState();
  return useMessengerSettings.getState().settings.nickname ?? users.find(({ id }) => id === currentUserId)?.name ?? i18n.t('defaultUser');
};

let timers: number[] = [];
const later = (action: () => void, delay: number): void => {
  timers.push(window.setTimeout(action, delay));
};
const cancelAll = (): void => {
  timers.forEach((timer) => window.clearTimeout(timer));
  timers = [];
};

/** Conversation dont la fenêtre est devant : un message n'y déclenche pas d'annonce. */
let isConversationActive: (friend: Friend) => boolean = () => false;
export const setActivityCheck = (check: (friend: Friend) => boolean): void => {
  isConversationActive = check;
};

export const useMessengerStore = create<MessengerState>((set, get) => {
  const edit = (friend: Friend, changes: (conversation: Conversation) => Partial<Conversation>) =>
    set(({ conversations }) => {
      const conversation = conversations[friend] ?? EMPTY;
      return { conversations: { ...conversations, [friend]: { ...conversation, ...changes(conversation) } } };
    });
  const addLine = (friend: Friend, from: Line['from'], text: string) =>
    edit(friend, ({ lines }) => ({ lines: [...lines, { from, text, time: systemNow() }] }));
  const announce = (toast: Toast) => {
    set({ toast });
    later(() => get().toast === toast && set({ toast: null }), TOAST_MS);
  };
  const receive: MessengerState['receive'] = (friend, key, onSent) => {
    const text = i18n.t(`Messenger:reply.${friend}.${key}`, { user: nicknameOf(), interpolation: { escapeValue: false } });
    const { read, type } = delaysOf(friend, text);
    later(() => edit(friend, () => ({ isTyping: true })), read);
    // Le téléphone posé près des enceintes capte certains messages avant nous.
    const crackle = crackleBefore(read + type);
    if (crackle) later(() => crackle.play() && tried('telephone-pres-des-enceintes'), crackle.wait);
    later(() => {
      edit(friend, () => ({ isTyping: false }));
      addLine(friend, friend, text);
      playSound('messengerMessage');
      if (!isConversationActive(friend)) announce({ friend, kind: 'message', text });
      onSent?.();
    }, read + type);
  };

  return {
    status: null,
    presence: PRESENCE,
    conversations: {},
    toast: null,
    signIn: () => {
      if (get().status !== null) return;
      set({ status: 'connecting' });
      later(() => {
        set({ status: 'online' });
        playSound('messengerOnline');
      }, 1800);
      later(() => !get().conversations.sophie && receive('sophie', 'first'), SOPHIE_MS);
      // C'est elle, sur son propre ordinateur ; et ce n'est pas à Kévin qu'elle veut parler.
      if (isGuest(currentMachine())) return;
      later(() => {
        set({ presence: { ...get().presence, josette: 'online' } });
        announce({ friend: 'josette', kind: 'online', text: '' });
        tried('messenger-mamie');
        playSound('messengerOnline');
        // Elle prévient quand un courrier attend au sujet de son ordinateur.
        const letter = currentMachine() === 'bureau' ? readVisit().letters.at(-1) : undefined;
        if (letter) receive('josette', letter.kind);
      }, JOSETTE_MS);
    },
    signOut: () => {
      cancelAll();
      set({ status: null, presence: PRESENCE, conversations: {}, toast: null });
    },
    setStatus: (status) => set({ status }),
    send: (friend, text) => {
      addLine(friend, 'me', text);
      const { presence, conversations } = get();
      if (presence[friend] === 'offline' || useMessengerSettings.getState().settings.blocked.includes(friend)) {
        addLine(friend, 'system', i18n.t('Messenger:undelivered', { text, interpolation: { escapeValue: false } }));
        if (presence[friend] !== 'offline') tried('messenger-bloquer');
        return;
      }
      const count = conversations[friend]?.count ?? 0;
      edit(friend, () => ({ count: count + 1 }));
      tried('messenger-discuter');
      if (mentionsHomePage(text)) receive(friend, 'page', () => noteGuest(friend));
      else receive(friend, topicOf(text, count));
    },
    receive,
    closeToast: () => set({ toast: null }),
  };
});

/** Un ami parle le premier, s'il est là et que nous le sommes aussi. */
export const hearFrom = (friend: Friend, key: string): void => {
  const { status, presence, receive } = useMessengerStore.getState();
  const isBlocked = useMessengerSettings.getState().settings.blocked.includes(friend);
  if (status !== null && status !== 'connecting' && presence[friend] !== 'offline' && !isBlocked) receive(friend, key);
};

onSessionReset(() => useMessengerStore.getState().signOut());
