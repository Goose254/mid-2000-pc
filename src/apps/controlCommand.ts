import { useAppsStore } from '@/common/stores/appsStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { CONTROL_PANEL, ExplorerLaunchArgs, SystemPlace } from './Explorer/locations';
import { getAppById } from './registry';

/** Mots que comprend `control`, en plus des fichiers `.cpl`. */
const APPLETS: Record<string, string> = {
  desktop: 'desk.cpl',
  color: 'desk.cpl',
  'date/time': 'timedate.cpl',
  international: 'intl.cpl',
  userpasswords: 'nusrmgr.cpl',
  mouse: 'main.cpl',
  keyboard: 'keyboard.cpl',
  access: 'access.cpl',
};

/** Dossiers de Windows qu'ouvrent `control`, ou `ncpa.cpl` tout seul. */
const PLACES: Record<string, SystemPlace> = {
  printers: 'printers',
  fonts: 'fonts',
  admintools: 'administrative',
  netconnections: 'network',
  'ncpa.cpl': 'network',
};

/** Fichier `.cpl` qui ouvre un dossier et non un programme. */
export const isFolderApplet = (name: string): boolean => name.endsWith('.cpl') && name in PLACES;

/** Commande `control` : le Panneau de configuration, ou l'une de ses icônes. */
export const runControl = (argument = ''): void => {
  const name = argument.trim().toLowerCase();
  if (name === 'taskbar') {
    useOverlaysStore.getState().setShowsTaskbarProperties(true);
    return;
  }
  if (PLACES[name]) {
    void useAppsStore.getState().launchApp('explorer.exe', { location: { kind: 'system', place: PLACES[name] } } satisfies ExplorerLaunchArgs);
    return;
  }
  const applet = getAppById(APPLETS[name] ?? name);
  const { launchApp } = useAppsStore.getState();
  if (applet?.id.endsWith('.cpl')) void launchApp(applet.id);
  else void launchApp('explorer.exe', { location: CONTROL_PANEL } satisfies ExplorerLaunchArgs);
};
