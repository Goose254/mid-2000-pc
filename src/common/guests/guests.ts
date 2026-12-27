/** Les ordinateurs des autres, et ce qu'on en sait sans charger leur histoire. */
import { friendOf } from '@/common/stores/contactsStore';
import * as josette from '@/josette/visit';
import * as kevin from '@/kevin/visit';
import { GuestId } from '../network/machine';
import type { Preparation } from './prepare';

interface Guest {
  readVisit: () => { isHere: boolean; isPrepared: boolean; letters: { kind: string }[] };
  comeAgain: () => void;
  prepare: () => Promise<Preparation>;
}

export const GUESTS: Record<GuestId, Guest> = {
  josette: { ...josette, prepare: async () => (await import('@/josette/prepare')).prepareComputer() },
  kevin: { ...kevin, prepare: async () => (await import('@/kevin/prepare')).prepareComputer() },
};

/** Ordinateur prêté par la personne qui a cette adresse. */
export const guestAt = (address: string): GuestId | null => {
  const friend = friendOf(address);
  return friend && friend in GUESTS ? (friend as GuestId) : null;
};
