import { useAppsStore } from '@/common/stores/appsStore';
import { isAddress, saveContact, useContactsStore } from '@/common/stores/contactsStore';

/** Ajoute l'expéditeur d'un message au Carnet d'adresses, s'il n'y est pas. */
export const addSender = (name: string, address: string): boolean => {
  const { contacts } = useContactsStore.getState().settings;
  if (!isAddress(address) || contacts.some((contact) => contact.address.toLowerCase() === address.toLowerCase())) return false;
  saveContact({ id: `${Date.now()}`, name, address });
  return true;
};

export const openAddressBook = (): void => void useAppsStore.getState().launchApp('wab.exe');
