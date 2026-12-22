import { useAppsStore } from '@/common/stores/appsStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { CONTROL_PANEL, ExplorerLaunchArgs } from './Explorer/locations';
import { getAppById } from './registry';

/** Mots que comprend `control`, en plus des fichiers `.cpl`. */
const APPLETS: Record<string, string> = {
  desktop: 'desk.cpl',
  color: 'desk.cpl',
  'date/time': 'timedate.cpl',
  international: 'intl.cpl',
  userpasswords: 'nusrmgr.cpl',
};

/** Commande `control` : le Panneau de configuration, ou l'une de ses icônes. */
export const runControl = (argument = ''): void => {
  const name = argument.trim().toLowerCase();
  if (name === 'taskbar') {
    useOverlaysStore.getState().setShowsTaskbarProperties(true);
    return;
  }
  const applet = getAppById(APPLETS[name] ?? name);
  const { launchApp } = useAppsStore.getState();
  if (applet?.id.endsWith('.cpl')) void launchApp(applet.id);
  else void launchApp('explorer.exe', { location: CONTROL_PANEL } satisfies ExplorerLaunchArgs);
};
