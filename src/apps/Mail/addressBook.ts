import { singleWindowApp } from '@/apps/singleWindowApp';
import { AddressBookMainWindow } from './components/AddressBook';

/** Carnet d'adresses (`wab.exe`). */
export const AddressBookApp = singleWindowApp(AddressBookMainWindow);
