import { AppImplementation, AppInstanceControl } from '../../common/types/appTemplate';
import { UserAccountsMainWindow } from './components/MainWindow';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';

/**
 * Applet « Comptes d'utilisateurs » du Panneau de configuration.
 * Réutilise le shell de fenêtre existant (windowsStore.openWindow), à l'image
 * des autres apps (Explorer, TaskManager). Sa fiche (nom, icônes, taille,
 * entrée du menu Démarrer) est dans le registre `src/apps/registry.ts`.
 */
export const UserAccountsApp: AppImplementation<object> = {
  MainWindow: UserAccountsMainWindow,
  init: function (pid: string): AppInstanceControl {
    const { name, icons, defaultWindowSize, MainWindow } = this;

    const windowId = getWindowIdForInstance(pid, 'main');

    useWindowsStore.getState().openWindow(
      windowId,
      pid,
      name,
      <MainWindow />,
      <img src={icons.xsmall} alt="" />,
      { size: defaultWindowSize }
    );

    return {
      killInstance: () => {},
    };
  },
};
