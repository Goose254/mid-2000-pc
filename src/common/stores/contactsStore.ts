import i18n from '@/i18n';
import { createSettingsStore } from './settingsStore';

export interface Contact {
  id: string;
  name: string;
  address: string;
  homePhone?: string;
  workPhone?: string;
  notes?: string;
}

/** Les amis de la simulation : ils répondent au courrier et sur Messenger. */
export const FRIENDS = {
  kevin: 'kevin@toile2000.pc',
  josette: 'josette.dupuis@toile2000.pc',
  sophie: 'sophie.m@toile2000.pc',
  julien: 'julien@bidouille.pc',
} as const;
export type Friend = keyof typeof FRIENDS;

const PHONES: Record<Friend, string> = { kevin: '01 23 45 67 89', josette: '02 34 56 78 90', sophie: '06 12 34 56 78', julien: '' };

/** Carnet d'adresses, commun à Outlook Express et au programme du même nom. */
export const useContactsStore = createSettingsStore<{ contacts: Contact[] }>('mid-2000-pc-contacts-v1', {
  contacts: (Object.keys(FRIENDS) as Friend[]).map((id) => ({ id, name: i18n.t(`contacts.${id}`), address: FRIENDS[id], homePhone: PHONES[id] })),
});

export const friendOf = (address: string): Friend | null =>
  (Object.keys(FRIENDS) as Friend[]).find((id) => FRIENDS[id] === address.trim().toLowerCase()) ?? null;

export const isAddress = (text: string): boolean => /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(text.trim());

/** Remplace le contact de même identifiant, ou l'ajoute. */
export const saveContact = (contact: Contact): void => {
  const { settings, change } = useContactsStore.getState();
  const exists = settings.contacts.some(({ id }) => id === contact.id);
  change({ contacts: exists ? settings.contacts.map((other) => (other.id === contact.id ? contact : other)) : [...settings.contacts, contact] });
};

export const removeContact = (id: string): void => {
  const { settings, change } = useContactsStore.getState();
  change({ contacts: settings.contacts.filter((contact) => contact.id !== id) });
};
