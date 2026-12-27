import { GUESTS } from '@/common/guests/guests';
import { currentMachine } from '@/common/network/machine';
import { readStored } from '@/common/utils/storage';
import type { Message } from './mailStore';

/** Messages non lus, sans charger Outlook Express : l'écran d'accueil les annonce. Les lettres qui attendent d'être relevées comptent aussi. */
export const unreadCount = (): number => {
  const { messages = [] } = (readStored('mid-2000-pc-mail-v1') ?? {}) as { messages?: Message[] };
  const waiting = currentMachine() === 'bureau' ? Object.values(GUESTS).reduce((total, { readVisit }) => total + readVisit().letters.length, 0) : 0;
  return waiting + messages.filter(({ folder, isRead }) => folder === 'inbox' && !isRead).length;
};
