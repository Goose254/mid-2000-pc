import type { ComponentProps } from 'react';
import { AppImplementation, AppInstanceControl } from '../../common/types/appTemplate';
import { NotepadMainWindow } from './components/MainWindow';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { getAppName } from '@/apps/registry';
import { getWindowIdForInstance } from '@/common/utils/windowId';

/** Arguments de lancement du Bloc-notes (`notepad.exe`). */
export interface NotepadLaunchArgs {
  /** Chemin du fichier à ouvrir ; sans argument, le document est vierge. */
  path: string;
}

/**
 * Bloc-notes (`notepad.exe`). Sa fiche (nom, icônes, taille) est dans le
 * registre `src/apps/registry.ts`. Pour l'ouvrir sur un fichier existant, voir
 * `openPath` (`src/apps/openPath.ts`).
 */
export const NotepadApp: AppImplementation<ComponentProps<typeof NotepadMainWindow>, NotepadLaunchArgs> = {
  MainWindow: NotepadMainWindow,
  init: function (pid: string, args?: NotepadLaunchArgs): AppInstanceControl {
    const { icons, defaultWindowSize, MainWindow } = this;
    const windowId = getWindowIdForInstance(pid, 'main');

    useWindowsStore.getState().openWindow(
      windowId,
      pid,
      getAppName(this), // complété par le nom du document dès l'affichage
      <MainWindow windowId={windowId} initialPath={args?.path ?? null} />,
      <img src={icons.xsmall} alt="" />,
      { size: defaultWindowSize }
    );

    return { killInstance: () => {} };
  },
};
