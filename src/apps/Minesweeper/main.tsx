import { AppImplementation, AppInstanceControl } from '../../common/types/appTemplate';
import { MinesweeperMainWindow } from './components/MainWindow';
import { loadOptions, paramsOf } from './components/options';
import { getWindowSize } from './components/useMinesweeper';

// Importe tes stores correspondants
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getAppName } from '@/apps/registry';
import { getWindowIdForInstance } from '@/common/utils/windowId';

// La fiche du Démineur (identifiant, nom, icônes, icône du bureau) est dans le
// registre `src/apps/registry.ts`.
export const MinesweeperApp: AppImplementation<{ windowId: string }> = {
  MainWindow: MinesweeperMainWindow,
  init: function (pid: string): AppInstanceControl {
    const { icons, MainWindow } = this;
    const name = getAppName(this);

    const { rows, cols } = paramsOf(loadOptions());

    // Génère un ID de fenêtre stable pour cette instance
    const windowId = getWindowIdForInstance(pid, 'main');

    // Ouvre la fenêtre principale via le store windows
    useWindowsStore.getState().openWindow(
      windowId,
      pid,
      name,
      <MainWindow windowId={windowId} />,
      <img src={icons.xsmall} alt="" />,
      {
        buttons: {
          maximize: {
            visible: true,
            enabled: false,
          }
        },
        fixedSize: true,
        // Taille dérivée de la grille de la dernière partie.
        size: getWindowSize(rows, cols),
      },
    );

    // On retourne l'objet de contrôle pour cette instance
    return {
      killInstance: () => {},
    };
  }
};
