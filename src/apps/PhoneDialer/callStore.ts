import { create } from 'zustand';

import { useContactsStore } from '@/common/stores/contactsStore';
import { tried } from '@/common/tips/triedStore';
import i18n from '@/i18n';
import { logCall } from './callLog';
import { playTone } from './line';
import { CLOCK, digitsOf, findCallee, outcomeOf, withRedial } from './numbers';
import { useDialerStore, type Entry } from './settings';
import { DIGIT_MS, isKey, keyTone, NETWORK_TONES, PAUSE_MS, type Tone } from './tones';

export type CallState = 'connecting' | 'ringing' | 'connected' | 'busy' | 'unavailable' | 'disconnected';

export interface Call extends Entry {
  state: CallState;
  /** Début de la conversation. */
  connectedAt: number | null;
  /** Ce que dit le correspondant. */
  message: string | null;
}

const DIAL_TONE_MS = 1200;
const ROUTING_MS = 900;
const RINGS_BEFORE_ANSWER_MS = 6000;
const NO_ANSWER_MS = 32000;
const CONVERSATION_MS = 20000;
const END_TONE_MS = 4000;

/** Appels déjà passés depuis l'ouverture : rappeler un numéro peut donner autre chose. */
let attempts = 0;
let timers: ReturnType<typeof setTimeout>[] = [];
let stopTone = () => {};

const after = (delay: number, action: () => void) => timers.push(setTimeout(action, delay));
const play = (tone: Tone, seconds?: number) => {
  stopTone();
  stopTone = playTone(tone, seconds);
};
const silence = () => {
  timers.forEach(clearTimeout);
  timers = [];
  stopTone();
  stopTone = () => {};
};

interface CallStore {
  call: Call | null;
  dial: (entry: Entry) => void;
  hangUp: () => void;
  /** Oublie l'appel terminé. */
  clear: () => void;
}

const isOver = ({ state }: Call): boolean => state === 'disconnected' || state === 'unavailable';

/** Un appel à la fois : la ligne est celle du modem. */
export const useCallStore = create<CallStore>((set, get) => {
  const update = (changes: Partial<Call>) => set(({ call }) => ({ call: call && { ...call, ...changes } }));

  const end = (state: 'disconnected' | 'unavailable') => {
    const call = get().call!;
    const seconds = call.connectedAt ? (Date.now() - call.connectedAt) / 1000 : 0;
    logCall(call, seconds, i18n.t(`state.${call.state === 'busy' ? 'busy' : call.connectedAt ? 'connected' : 'unavailable'}`, { ns: 'PhoneDialer' }));
    update({ state });
  };

  /** La ligne se libère au bout de quelques secondes de tonalité. */
  const fail = () => {
    play(NETWORK_TONES.congestion, END_TONE_MS / 1000);
    end('unavailable');
  };

  const answer = (message: string) => {
    stopTone();
    update({ state: 'connected', connectedAt: Date.now() });
    after(700, () => update({ message }));
    after(CONVERSATION_MS, () => {
      play(NETWORK_TONES.busy, END_TONE_MS / 1000);
      end('disconnected');
    });
  };

  const reach = ({ address }: Entry) => {
    const { contacts } = useContactsStore.getState().settings;
    const outcome = outcomeOf(address, contacts, attempts++);
    if (outcome === 'unavailable') return fail();
    if (outcome === 'busy') {
      play(NETWORK_TONES.busy);
      update({ state: 'busy' });
      return after(20000, () => {
        silence();
        end('disconnected');
      });
    }
    play(NETWORK_TONES.ringing);
    update({ state: 'ringing' });
    if (outcome === 'noAnswer') return after(NO_ANSWER_MS, fail);
    after(RINGS_BEFORE_ANSWER_MS, () => {
      const t = i18n.getFixedT(null, 'PhoneDialer', 'answers');
      const callee = findCallee(address, contacts);
      tried(digitsOf(address) === CLOCK ? 'horloge-parlante' : 'telephoner-ami');
      const time = new Date().toLocaleTimeString(i18n.language);
      answer(digitsOf(address) === CLOCK ? t('clock', { time }) : t(callee!.id, { defaultValue: t('other', { name: callee!.name }) }));
    });
  };

  return {
    call: null,
    dial: (dialed) => {
      const { call } = get();
      // Un numéro tapé prend le nom du contact à qui il appartient.
      const callee = dialed.name === dialed.address && findCallee(dialed.address, useContactsStore.getState().settings.contacts);
      const entry = callee ? { ...dialed, name: callee.name } : dialed;
      silence();
      if (call && !isOver(call)) end('disconnected');
      const { settings, change } = useDialerStore.getState();
      change({ redial: withRedial(settings.redial, entry) });
      set({ call: { ...entry, state: 'connecting', connectedAt: null, message: null } });
      // Par Internet, il faudrait que l'autre ordinateur ait lui aussi le Numéroteur ouvert.
      if (entry.kind === 'internet') return void after(5000, () => end('unavailable'));

      play(NETWORK_TONES.dial);
      const keys = [...digitsOf(entry.address)].filter(isKey);
      keys.forEach((key, index) => after(DIAL_TONE_MS + index * (DIGIT_MS + PAUSE_MS), () => play(keyTone(key), DIGIT_MS / 1000)));
      after(DIAL_TONE_MS + keys.length * (DIGIT_MS + PAUSE_MS) + ROUTING_MS, () => reach(entry));
    },
    hangUp: () => {
      const { call } = get();
      silence();
      if (call && !isOver(call)) end('disconnected');
    },
    clear: () => {
      silence();
      set({ call: null });
    },
  };
});

export const isCallActive = (call: Call | null): boolean => call !== null && !isOver(call);
