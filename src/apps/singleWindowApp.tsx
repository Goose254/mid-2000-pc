import type { AppImplementation, AppInstanceControl } from '@/common/types/appTemplate';
import type { WindowInfo } from '@/common/types/window';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { getAppName } from './registry';

export interface SingleWindowProps<Args = undefined> {
  windowId: string;
  /** Arguments du lancement (document à ouvrir, onglet à montrer...). */
  args?: Args;
}

type WindowOptions = Partial<Pick<WindowInfo, 'fixedSize' | 'buttons' | 'taskbarButton'>>;

/** Fenêtre de taille fixe : « Agrandir » est grisé. */
export const FIXED_WINDOW: WindowOptions = {
  fixedSize: true,
  buttons: { maximize: { visible: true, enabled: false } },
};

/** Feuille de propriétés : seulement « Fermer », mais un bouton dans la barre des tâches. */
export const SHEET_WINDOW: WindowOptions = {
  fixedSize: true,
  taskbarButton: true,
  buttons: { minimize: { visible: false, enabled: false }, maximize: { visible: false, enabled: false } },
};

/** Application qui n'a qu'une fenêtre, ouverte au lancement avec le nom de l'application pour titre. */
export const singleWindowApp = <Args = undefined,>(
  MainWindow: (props: SingleWindowProps<Args>) => React.ReactNode,
  options: WindowOptions = {}
): AppImplementation<SingleWindowProps<Args>, Args> => ({
  MainWindow,
  init: function (pid: string, args?: Args): AppInstanceControl {
    const windowId = getWindowIdForInstance(pid, 'main');
    useWindowsStore.getState().openWindow(
      windowId,
      pid,
      getAppName(this),
      <MainWindow windowId={windowId} args={args} />,
      <img src={this.icons.xsmall} alt="" />,
      { size: this.defaultWindowSize, ...options }
    );
    return { killInstance: () => {} };
  },
});
