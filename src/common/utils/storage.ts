import { MachineId, machineStorage } from '../network/machine';

/**
 * Lecture et écriture JSON dans le localStorage, tolérantes au mode privé, au
 * quota dépassé et à un contenu illisible. Sans `machine`, c'est celui de cet
 * ordinateur.
 */
export const readStored = (key: string, machine?: MachineId): unknown => {
  try {
    const raw = machineStorage.getItem(key, machine);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};

export const writeStored = (key: string, value: unknown, machine?: MachineId): void => {
  try {
    machineStorage.setItem(key, JSON.stringify(value), machine);
  } catch {
    // Stockage indisponible : le réglage ne vaut que pour cette visite.
  }
};

export const removeStored = (key: string, machine?: MachineId): void => {
  try {
    machineStorage.removeItem(key, machine);
  } catch {
    // Rien n'y était.
  }
};
