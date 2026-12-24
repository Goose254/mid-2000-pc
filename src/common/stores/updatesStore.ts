import { createSettingsStore } from './settingsStore';
import { logEvent } from './eventLogStore';
import { systemNow } from '../utils/systemClock';
import { tried } from '../tips/triedStore';

/** Mises à jour que propose Windows Update : article de la Base de connaissances et taille en Ko. */
export const UPDATES = {
  KB835935: { size: 272_391, kind: 'critical' },
  KB823980: { size: 1_285, kind: 'critical' },
  KB828741: { size: 2_458, kind: 'critical' },
  KB890830: { size: 1_126, kind: 'critical' },
  KB811113: { size: 5_324, kind: 'optional' },
  KB904942: { size: 742, kind: 'optional' },
  nForce: { size: 3_891, kind: 'hardware' },
} as const;
export type UpdateId = keyof typeof UPDATES;

export interface InstalledUpdate {
  id: UpdateId;
  time: number;
}

/** Mises à jour installées, la plus récente en tête. */
export const useUpdatesStore = createSettingsStore<{ installed: InstalledUpdate[] }>('mid-2000-pc-updates-v1', { installed: [] });

export const pendingUpdates = (): UpdateId[] => {
  const { installed } = useUpdatesStore.getState().settings;
  return (Object.keys(UPDATES) as UpdateId[]).filter((id) => !installed.some((update) => update.id === id));
};

/** Installe les mises à jour encore attendues parmi `ids`, et les renvoie. */
export const installUpdates = (ids: string[]): UpdateId[] => {
  const added = pendingUpdates().filter((id) => ids.includes(id));
  if (added.length > 0) {
    const { settings, change } = useUpdatesStore.getState();
    change({ installed: [...added.map((id) => ({ id, time: systemNow() })), ...settings.installed] });
    logEvent('system', 'info', 'Windows Update Agent', 19, 'updates', { count: String(added.length) });
    tried('windows-update-installer');
  }
  return added;
};

export const updateSize = (ids: UpdateId[]): number => ids.reduce((total, id) => total + UPDATES[id].size, 0);
