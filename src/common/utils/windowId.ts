export function getWindowIdForInstance(pid: string, windowType: string = 'main'): string {
  return `${pid}_${windowType}`;
}

/** Identifiant de l'application d'après son pid (`notepad.exe-3` → `notepad.exe`). */
export const getAppIdFromPid = (appPid: string): string => appPid.replace(/-\d+$/, '');
