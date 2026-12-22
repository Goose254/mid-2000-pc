const ICONS = import.meta.glob<string>('/src/assets/perfmon/*.png', { eager: true, query: '?url', import: 'default' });
/** Image de la barre d'outils, ou d'un dossier de la console (`node-…`). */
export const perfIcon = (name: string): string => ICONS[`/src/assets/perfmon/${name}.png`];

/** Dossiers de « Journaux et alertes de performance ». */
export const LOG_FOLDERS = ['counterLogs', 'traceLogs', 'alerts'] as const;
