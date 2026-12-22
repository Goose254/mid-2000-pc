import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { getAppIdFromPid } from '@/common/utils/windowId';

export interface HelpLaunchArgs {
  /** Identifiant d'une rubrique (`topics/*.html`). */
  topic?: string;
  /** Ouvre l'index, où l'on cherche un mot. */
  index?: boolean;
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
  'freecell.exe': 'games',
  'spider.exe': 'games',
  'mshearts.exe': 'games',
  'reversi.exe': 'games',
  'checkers.exe': 'games',
  'msimn.exe': 'mail',
  'wab.exe': 'mail',
  'msmsgs.exe': 'mail',
  'moviemk.exe': 'movie',
  'mplayer2.exe': 'movie',
  'cleanmgr.exe': 'maintenance',
  'dfrg.msc': 'maintenance',
  'compmgmt.msc': 'maintenance',
  'devmgmt.msc': 'maintenance',
  'services.msc': 'maintenance',
  'eventvwr.msc': 'maintenance',
  'msconfig.exe': 'maintenance',
  'taskmgr.exe': 'taskmgr',
  'wscui.cpl': 'security',
  'firewall.cpl': 'firewall',
  'wuaucpl.cpl': 'maintenance',
  'calc.exe': 'calculator',
  'regedit.exe': 'regedit',
  'grostemps.exe': null,
  'shvlzm.exe': 'games',
  'bckgzm.exe': 'games',
  'osk.exe': 'accessibility',
  'magnify.exe': 'accessibility',
  'narrator.exe': 'accessibility',
  'access.cpl': 'accessibility',
  'sndvol32.exe': 'sound',
  'sndrec32.exe': 'sound',
  'mmsys.cpl': 'sound',
  'rstrui.exe': 'maintenance',
  'mstask.exe': 'maintenance',
  'perfmon.msc': 'maintenance',
  'dxdiag.exe': 'hardware',
  'mstsc.exe': 'remote',
  'dialer.exe': 'remote',
  'prnqueue.exe': 'printing',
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

export const openHelpIndex = (): void => void useAppsStore.getState().launchApp('helpctr.exe', { index: true } satisfies HelpLaunchArgs);
