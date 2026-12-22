import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getAppIdFromPid } from '@/common/utils/windowId';

export interface HelpLaunchArgs {
  /** Identifiant d'une rubrique (`topics/*.html`). */
  topic?: string;
}

/** Rubrique qui parle de chaque programme ; `null` s'il a sa propre aide. */
const TOPICS: Record<string, string | null> = {
  'notepad.exe': 'notepad',
  'wordpad.exe': 'wordpad',
  'mspaint.exe': 'paint',
  'wmplayer.exe': 'media',
  'shimgvw.dll': 'media',
  'iexplore.exe': 'internet',
  'cmd.exe': 'cmd',
  'sol.exe': 'games',
  'taskmgr.exe': 'taskmgr',
  'winmine.exe': null,
};

/** Touche F1 : l'aide de la fenêtre active, à défaut l'accueil. */
export const openHelpOfActiveWindow = (): void => {
  const active = useWindowsStore.getState().windows.find((window) => window.isActive);
  const topic = active && TOPICS[getAppIdFromPid(active.appPid)];
  if (topic !== null) openHelp(topic);
};

/** Ouvre le Centre d'aide et de support, sur une rubrique ou sur l'accueil. */
export const openHelp = (topic?: string): void =>
  void useAppsStore.getState().launchApp('helpctr.exe', { topic } satisfies HelpLaunchArgs);
