import { createSettingsStore } from './settingsStore';
import { programOpened } from '../tips/detect';
import { systemNow } from '../utils/systemClock';

/** Windows compte les lancements des trente derniers jours. */
const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;
/** Au-delà, la fréquence ne change plus. */
const MAX_LAUNCHES = 20;

export type Frequency = 'rarely' | 'occasionally' | 'frequently';

/** Dates de lancement de chaque programme, la plus récente à la fin. */
export const useProgramUseStore = createSettingsStore<{ launches: Record<string, number[]> }>('mid-2000-pc-program-use-v1', { launches: {} });

export const recordUse = (appId: string): void => {
  programOpened(appId);
  const { settings, change } = useProgramUseStore.getState();
  change({ launches: { ...settings.launches, [appId]: [...(settings.launches[appId] ?? []), systemNow()].slice(-MAX_LAUNCHES) } });
};

/** Fréquence et dernière utilisation, telles que les montre « Ajout/Suppression de programmes ». */
export const programUse = (launches: number[] = [], now = systemNow()): { frequency: Frequency; last?: number } => {
  const recent = launches.filter((time) => now - time < PERIOD_MS).length;
  return { frequency: recent > 9 ? 'frequently' : recent > 2 ? 'occasionally' : 'rarely', last: launches[launches.length - 1] };
};
