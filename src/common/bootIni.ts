/** `C:\boot.ini`, que lit et modifie l'Utilitaire de configuration système. */
export const BOOT_INI_PATH = 'C:\\boot.ini';

/** Options de démarrage de l'onglet BOOT.INI. */
export const BOOT_FLAGS = ['/SAFEBOOT', '/NOGUIBOOT', '/BOOTLOG', '/BASEVIDEO', '/SOS'] as const;

export const bootTimeout = (content: string): number => Number(content.match(/^timeout=(\d+)/im)?.[1] ?? 30);

export const setBootTimeout = (content: string, seconds: number): string =>
  content.replace(/^timeout=\d*/im, `timeout=${Math.min(999, Math.max(3, Math.round(seconds) || 3))}`);

/** Zéro seconde : Windows démarre sans montrer la liste des systèmes. */
export const hideBootList = (content: string): string => content.replace(/^timeout=\d*/im, 'timeout=0');

/** Ligne du système d'exploitation, celle qui porte les options. */
const osLine = (content: string): string | undefined => content.split(/\r?\n/).find((line) => /^multi.*=".*"/i.test(line));

export const hasBootFlag = (content: string, flag: string): boolean => new RegExp(`${flag}(?![\\w-])`, 'i').test(osLine(content) ?? '');

export const setBootFlag = (content: string, flag: string, isOn: boolean): string => {
  const line = osLine(content);
  if (!line || hasBootFlag(content, flag) === isOn) return content;
  return content.replace(line, isOn ? `${line} ${flag}` : line.replace(new RegExp(`\\s*${flag}(?![\\w-])`, 'i'), ''));
};
