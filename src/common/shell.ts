import { useAppsStore } from './stores/appsStore';
import { useBalloonStore } from './stores/balloonStore';
import { useFileJobsStore } from './stores/fileJobsStore';
import { useOverlaysStore } from './stores/overlaysStore';
import { SHELL_APP, useShellStore } from './stores/shellStore';
import { useStartMenuStore } from './stores/startMenuStore';
import { tried } from './tips/triedStore';

/**
 * Termine `explorer.exe` : le Bureau, la barre des tâches et les dossiers
 * partent ensemble, copies en cours comprises. Lancer l'Explorateur les ramène
 * (voir `appsStore.openApp`).
 */
export const endShell = (): void => {
  const { instances, killInstance } = useAppsStore.getState();
  instances.filter(({ appId }) => appId === SHELL_APP).forEach(({ pid }) => killInstance(pid));
  useStartMenuStore.setState({ isStartMenuVisible: false, dialog: null });
  useOverlaysStore.setState({ powerDialog: null, showsTaskbarProperties: false });
  useFileJobsStore.setState({ jobs: [], dropMenu: null });
  useBalloonStore.setState({ balloon: null, waiting: [] });
  useShellStore.setState({ isRunning: false });
  tried('sans-explorateur');
};
