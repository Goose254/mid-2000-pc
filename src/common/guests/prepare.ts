/** Fabriquer l'ordinateur de quelqu'un d'autre depuis celui-ci : son disque et ses réglages. */
import { PREFIX, Settings } from '@/apps/SystemRestore/restore';
import type { PersistedFs } from '@/common/fs';
import { changeDiskOf } from '@/common/fs/persistence';
import { GuestId, machineStorage } from '@/common/network/machine';
import { lockName } from '@/common/network/presence';

export type Preparation = 'ready' | 'inUse' | 'failed';

export interface GuestComputer {
  disk: PersistedFs;
  settings: Settings;
}

/** Réglages au nom habituel, prêts à être rangés. */
export const asSettings = (settings: Record<string, unknown>): Settings =>
  Object.fromEntries(Object.entries(settings).map(([name, value]) => [`${PREFIX}${name}-v1`, JSON.stringify(value)]));

interface Guest {
  readVisit: () => { isPrepared: boolean };
  changeVisit: (changes: { isPrepared: boolean }) => void;
  make: (now: number) => GuestComputer | Promise<GuestComputer>;
}

/** Le prépare s'il ne l'est pas déjà ; `inUse` si un autre onglet le montre. */
export const createPreparation = (id: GuestId, { readVisit, changeVisit, make }: Guest) => {
  const build = async (): Promise<Preparation> => {
    try {
      const { disk, settings } = await make(Date.now());
      Object.keys(machineStorage.entries(id)).forEach((name) => machineStorage.removeItem(name, id));
      Object.entries(settings).forEach(([name, value]) => machineStorage.setItem(name, value, id));
      if (!(await changeDiskOf(id, (former) => Object.assign(former, disk)))) return 'failed';
      changeVisit({ isPrepared: true });
      return 'ready';
    } catch (error) {
      console.error(`L'ordinateur « ${id} » n'a pas pu être préparé`, error);
      return 'failed';
    }
  };
  return async (): Promise<Preparation> => {
    if (!navigator.locks) return readVisit().isPrepared ? 'ready' : build();
    return navigator.locks.request(lockName(id), { ifAvailable: true }, (lock) => (!lock ? 'inUse' : readVisit().isPrepared ? 'ready' : build())) as Promise<Preparation>;
  };
};
