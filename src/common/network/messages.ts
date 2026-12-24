/** « net send » : le service Affichage des messages. */
import { create } from 'zustand';
import { readStored, removeStored, writeStored } from '../utils/storage';
import { tried } from '../tips/triedStore';
import { hasService, Host, isReachable } from './hosts';
import { LINK, onLinkChange } from './link';
import { currentMachine, machineStorage } from './machine';

export interface NetMessage {
  from: string;
  to: string;
  text: string;
  /** Heure de l'expéditeur. */
  time: number;
}

/** Messages reçus et pas encore lus, le plus ancien d'abord. */
export const useMessagesStore = create<{ messages: NetMessage[]; dismiss: () => void }>((set) => ({
  messages: [],
  dismiss: () => set(({ messages }) => ({ messages: messages.slice(1) })),
}));

/** Relève les messages déposés par l'autre ordinateur. */
const collect = (): void => {
  const keys = Object.keys(machineStorage.entries()).filter((key) => key.startsWith(LINK.message)).sort();
  if (keys.length === 0) return;
  const received = keys.map((key) => readStored(key) as NetMessage | null).filter((message) => message !== null);
  keys.forEach((key) => removeStored(key));
  useMessagesStore.setState(({ messages }) => ({ messages: [...messages, ...received] }));
  if (currentMachine() === 'bureau') tried('activer-affichage-messages');
};

export const receiveMessages = (): (() => void) => {
  collect();
  return onLinkChange(LINK.message, collect);
};

let count = 0;

/** Envoie un message ; faux si personne ne le recevra. */
export const sendMessage = (host: Host, message: NetMessage): boolean => {
  if (!isReachable(host) || !hasService(host, 'Messenger')) return false;
  if (host.id === currentMachine()) useMessagesStore.setState(({ messages }) => ({ messages: [...messages, message] }));
  else {
    count += 1;
    writeStored(`${LINK.message}${Date.now()}-${String(count).padStart(4, '0')}`, message, host.id);
    if (host.id === 'salon') tried('net-send-salon');
  }
  return true;
};
