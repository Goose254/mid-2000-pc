export function getWindowIdForInstance(pid: string, windowType: string = 'main'): string {
  return `${pid}_${windowType}`;
}

/** Identifiant de l'application d'après son pid (`notepad.exe-3` → `notepad.exe`). */
export const getAppIdFromPid = (appPid: string): string => appPid.replace(/-\d+$/, '');

/** Sorte de fenêtre, pour retenir sa place : `msimn.exe-3_compose-2` → `msimn.exe_compose`. */
export const getWindowKind = (windowId: string, appPid: string): string =>
  getAppIdFromPid(appPid) + windowId.slice(appPid.length).replace(/-.*$/, '');
