import type { AppImplementation, AppInstanceControl } from '@/common/types/appTemplate';
import type { WindowInfo } from '@/common/types/window';
import { startWhatsThis } from '@/common/utils/whatsThis';
import { getWorkArea } from '@/common/utils/workArea';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getWindowIdForInstance } from '@/common/utils/windowId';
import { getAppName } from './registry';

export interface SingleWindowProps<Args = undefined> {
  windowId: string;
  /** Arguments du lancement (document à ouvrir, onglet à montrer...). */
  args?: Args;
}

type WindowOptions = Partial<Pick<WindowInfo, 'fixedSize' | 'buttons' | 'taskbarButton' | 'hideTitleIcon' | 'isFrameless' | 'alwaysOnTop'>>;

/** Fenêtre de taille fixe : « Agrandir » est grisé. */
export const FIXED_WINDOW: WindowOptions = {
  fixedSize: true,
  buttons: { maximize: { visible: true, enabled: false } },
};

/** Feuille de propriétés : seulement « ? » et « Fermer », sans icône, mais un bouton dans la barre des tâches. */
export const SHEET_WINDOW: WindowOptions = {
  fixedSize: true,
  taskbarButton: true,
  hideTitleIcon: true,
  buttons: {
    help: { visible: true, enabled: true, action: startWhatsThis },
    minimize: { visible: false, enabled: false },
    maximize: { visible: false, enabled: false },
  },
};

/** Application qui n'a qu'une fenêtre, ouverte au lancement avec le nom de l'application pour titre. */
export const singleWindowApp = <Args = undefined,>(
  MainWindow: (props: SingleWindowProps<Args>) => React.ReactNode,
  options: WindowOptions = {}
): AppImplementation<SingleWindowProps<Args>, Args> => ({
  MainWindow,
  init: function (pid: string, args?: Args): AppInstanceControl {
    const windowId = getWindowIdForInstance(pid, 'main');
    const { defaultWindowSize } = this;
    // Une feuille de propriétés tient sur un téléphone : son contenu se replie.
    const size = defaultWindowSize && {
      ...defaultWindowSize,
      width: Math.min(defaultWindowSize.width, getWorkArea().width),
    };
    useWindowsStore.getState().openWindow(
      windowId,
      pid,
      getAppName(this),
      <MainWindow windowId={windowId} args={args} />,
      <img src={this.icons.xsmall} alt="" />,
      { size, ...options }
    );
    return {
      killInstance: () => {},
      // Relancée alors qu'elle est déjà ouverte, sa fenêtre reçoit les nouveaux arguments.
      reopen: (next) =>
        useWindowsStore.getState().updateWindow(windowId, { content: <MainWindow windowId={windowId} args={next as Args} /> }),
    };
  },
});
