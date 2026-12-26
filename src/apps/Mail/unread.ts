import { currentMachine } from '@/common/network/machine';
import { readStored } from '@/common/utils/storage';
import { readVisit } from '@/josette/visit';
import type { Message } from './mailStore';

/** Messages non lus, sans charger Outlook Express : l'écran d'accueil les annonce. Le courrier de Mamie Josette qui l'attend compte aussi. */
export const unreadCount = (): number => {
  const { messages = [] } = (readStored('mid-2000-pc-mail-v1') ?? {}) as { messages?: Message[] };
  const waiting = currentMachine() === 'bureau' ? readVisit().letters.length : 0;
  return waiting + messages.filter(({ folder, isRead }) => folder === 'inbox' && !isRead).length;
};
