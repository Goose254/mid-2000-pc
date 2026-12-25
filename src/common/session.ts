import { useAppsStore } from './stores/appsStore';
import { useOverlaysStore } from './stores/overlaysStore';
import { useShellStore } from './stores/shellStore';
import { useStartMenuStore } from './stores/startMenuStore';
import { useSystemStore } from './stores/systemStore';
import { useTaskbarStore } from './stores/taskbarStore';
import { useWindowsStore } from './stores/windowsStore';

const resetListeners = new Set<() => void>();

/**
 * Enregistre un nettoyage à faire en fin de session. Les applications, chargées
 * à la demande, s'en servent pour vider leur propre état sans que le bundle
 * initial ait à les connaître.
 */
export const onSessionReset = (listener: () => void): void => {
  resetListeners.add(listener);
};

/**
 * Vide tout l'état d'une session Windows : fenêtres, applications, zone de
 * notification, menus. Appelé quand la session se termine (fermeture, arrêt,
 * redémarrage, écran bleu) ; l'utilisateur suivant trouve un bureau neuf.
 */
export const resetSession = (): void => {
  useWindowsStore.getState().resetWindows();
  useAppsStore.getState().resetInstances();
  useTaskbarStore.setState({ toolIcons: [] });
  useStartMenuStore.setState({ isStartMenuVisible: false, dialog: null });
  useOverlaysStore.setState({ powerDialog: null, showsTaskbarProperties: false });
  useSystemStore.setState({ isLocked: false, isStandby: false, isHibernating: false, screensaverPreview: null });
  useShellStore.setState({ isRunning: !useSystemStore.getState().isPromptShell });
  resetListeners.forEach((listener) => listener());
};
