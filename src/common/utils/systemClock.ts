import { readStored, writeStored } from './storage';

/**
 * Horloge du PC : l'heure réelle, plus le décalage choisi par l'utilisateur
 * dans le Setup du BIOS. Le décalage est conservé, comme par la pile
 * de la carte mère.
 */
const STORAGE_KEY = 'mid-2000-pc-clock-offset-v1';

const loadOffset = (): number => {
  const stored = readStored(STORAGE_KEY);
  return typeof stored === 'number' && Number.isFinite(stored) ? stored : 0;
};

let offset = loadOffset();

/** Date et heure du PC, en millisecondes. */
export const systemNow = (): number => Date.now() + offset;

export const systemDate = (): Date => new Date(systemNow());

/** Met le PC à l'heure. Moins d'une seconde d'écart vaut l'heure réelle. */
export const setSystemTime = (time: number): void => {
  const next = time - Date.now();
  offset = Math.abs(next) < 1000 ? 0 : next;
  writeStored(STORAGE_KEY, offset);
};
