import { singleWindowApp } from '../singleWindowApp';
import { UserAccountsMainWindow } from './components/MainWindow';

/** Applet « Comptes d'utilisateurs » du Panneau de configuration. */
export const UserAccountsApp = singleWindowApp(UserAccountsMainWindow);
