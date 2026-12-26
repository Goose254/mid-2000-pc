import { create } from 'zustand';
import { noteProgram } from '../machine/activity';
import { AppTemplate, AppInstance, AppInstanceControl } from '../types/appTemplate';
import { getAppById } from '@/apps/registry';
import { generatePid } from '../utils/pidGenerator';
import { recordUse } from './programUseStore';
import { SHELL_APP, useShellStore } from './shellStore';
import { useWindowsStore } from './windowsStore';
import { getWindowIdForInstance } from '../utils/windowId';

const defaultInstances: AppInstance[] = [
  {
    pid: 'ctfmon.exe-0',
    appId: 'ctfmon.exe',
    control: {killInstance: () => {}},
  },
  {
    pid: 'rundll32.exe-0',
    appId: 'rundll32.exe',
    control: {killInstance: () => {}},
  },
  {
    pid: 'alg.exe-0',
    appId: 'alg.exe',
    control: {killInstance: () => {}},
  },
]

interface AppsState {
  instances: AppInstance[];
  /**
   * Nombre d'applications en cours de chargement (code demandé au serveur,
   * fenêtre pas encore ouverte). Tant qu'il est positif, le bureau affiche le
   * curseur « flèche + sablier » de Windows XP.
   */
  pendingLaunches: number;
  /**
   * Lance une application du registre (`src/apps/registry.ts`) par son
   * identifiant, avec d'éventuels arguments de lancement. Retourne `false` si
   * l'identifiant est inconnu.
   *
   * Le code de l'application est chargé à la demande : la fenêtre ne s'ouvre
   * qu'une fois ce code (et ses styles) arrivé, donc jamais sur un cadre vide.
   */
  launchApp: (appId: string, args?: unknown) => boolean;
  /** Comme `launchApp`, et rend le pid une fois la fenêtre ouverte ; `null` si rien ne s'est ouvert. */
  openApp: (appId: string, args?: unknown) => Promise<string | null>;
  /** Démarre l’application en appelant sa fonction init */
  startApp: <Args = never>(app: AppTemplate<never, Args>, args?: Args) => string;
  /** Ferme l’instance de l’app correspondant au pid */
  killInstance: (pid: string) => void;
  /** Termine toutes les applications (fin de session). */
  resetInstances: () => void;
  /** Récupère les instances d’une app à partir de son id */
  getInstancesByAppId: (appId: string) => AppInstance[];
}

export const useAppsStore = create<AppsState>((set, get) => ({
  instances: [...defaultInstances],
  pendingLaunches: 0,
  launchApp: (appId, args) => {
    if (!getAppById(appId)) return false;
    void get().openApp(appId, args);
    return true;
  },
  openApp: async (appId, args) => {
    const definition = getAppById(appId);
    if (!definition) return null;

    // L'Explorateur ramène d'abord le Bureau ; si aucun dossier n'est demandé, il s'en tient là.
    if (appId === SHELL_APP && !useShellStore.getState().isRunning) {
      useShellStore.setState({ isRunning: true });
      if (args === undefined) return null;
    }

    recordUse(appId);
    noteProgram(appId);
    set((state) => ({ pendingLaunches: state.pendingLaunches + 1 }));
    return definition
      .load()
      .then((implementation) => {
        // Le registre est indexé par des chaînes : c'est le seul endroit où le
        // type des arguments de lancement n'est pas vérifié à la compilation.
        const app = { ...definition, ...implementation } as AppTemplate<never, unknown>;
        return get().startApp(app, args);
      })
      .catch((error: unknown) => {
        // Fichier de l'application introuvable (hors ligne, site redéployé
        // pendant la session...) : rien ne s'ouvre, et `MissingFile` le dit.
        console.error(`Impossible de lancer ${definition.id}`, error);
        return null;
      })
      .finally(() => {
        set((state) => ({ pendingLaunches: state.pendingLaunches - 1 }));
      });
  },
  startApp: (app, args) => {
    // Si l’app est en instance unique et qu’une instance existe déjà, on peut la ramener au premier plan
    const existing = get().instances.find((inst) => inst.appId === app.id);
    if (existing && !app.multiInstance) {
      // `restoreWindow` et non `bringToFront` : la fenêtre peut être réduite.
      useWindowsStore.getState().restoreWindow(getWindowIdForInstance(existing.pid, 'main'));
      if (args !== undefined || existing.control.staysInTray) {
        existing.control.reopen?.(args);
        set(({ instances }) => ({ instances: instances.map((instance) => (instance.pid === existing.pid ? { ...instance, args } : instance)) }));
      }
      return existing.pid;
    }
    const pid = generatePid(app.id);
    // Appel de la fonction d'initialisation de l'app
    const control: AppInstanceControl = app.init(pid, args);
    const newInstance: AppInstance = {
      pid,
      appId: app.id,
      args,
      control,
    };
    set((state) => ({
      instances: [newInstance, ...state.instances]
    }));
    return pid;
  },
  killInstance: (pid: string) => {
    const instance = get().instances.find((inst) => inst.pid === pid);
    if (!instance) return;

    // Retirée AVANT de fermer ses fenêtres : fermer la dernière rappelle
    // `killInstance`, qui ne trouve alors plus rien et s'arrête là.
    set((state) => ({
      instances: state.instances.filter((inst) => inst.pid !== pid)
    }));

    const { windows, closeWindow } = useWindowsStore.getState();
    windows.filter((w) => w.appPid === pid).forEach((w) => closeWindow(w.id));
    instance.control.killInstance();
  },
  resetInstances: () => {
    get().instances.forEach((instance) => instance.control.killInstance());
    set({ instances: [...defaultInstances] });
  },
  getInstancesByAppId: (appId: string) =>
    get().instances.filter((inst) => inst.appId === appId)
}));
