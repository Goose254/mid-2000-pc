/**
 * Les deux ordinateurs de la maison. Une page est l'un ou l'autre : chacun a
 * son disque, ses comptes et ses réglages, rangés à part dans le navigateur.
 */
export type MachineId = 'bureau' | 'salon';

interface Machine {
  /** Nom d'origine ; « Propriétés système » peut le changer. */
  name: string;
  address: string;
  /** Windows XP Professionnel : on peut s'en servir à distance. */
  isProfessional: boolean;
}

export const MACHINES: Record<MachineId, Machine> = {
  bureau: { name: 'PC-2005', address: '192.168.1.10', isProfessional: false },
  salon: { name: 'SALON', address: '192.168.1.11', isProfessional: true },
};

let current: MachineId = 'bureau';

export const currentMachine = (): MachineId => current;
export const otherMachine = (): MachineId => (current === 'bureau' ? 'salon' : 'bureau');
export const localAddress = (): string => MACHINES[current].address;

/** À appeler avant de lire quoi que ce soit : les stores se remplissent dès qu'ils sont chargés. */
export const setMachine = (machine: MachineId): void => {
  current = machine;
};

/** Clés de SALON dans le `localStorage` ; celles du premier ordinateur n'ont pas de préfixe. */
const SALON_PREFIX = 'salon/';

const scope = (machine: MachineId) => (machine === 'salon' ? SALON_PREFIX : '');

/** Nom, pour cet ordinateur, d'une clé du navigateur ; `null` si elle est à l'autre. */
export const localKey = (key: string, machine: MachineId = current): string | null => {
  if (machine === 'salon') return key.startsWith(SALON_PREFIX) ? key.slice(SALON_PREFIX.length) : null;
  return key.startsWith(SALON_PREFIX) ? null : key;
};

/** `localStorage` d'un ordinateur ; lève comme lui s'il est refusé ou plein. */
export const machineStorage = {
  getItem: (key: string, machine: MachineId = current): string | null => window.localStorage.getItem(scope(machine) + key),
  setItem: (key: string, value: string, machine: MachineId = current): void => window.localStorage.setItem(scope(machine) + key, value),
  removeItem: (key: string, machine: MachineId = current): void => window.localStorage.removeItem(scope(machine) + key),
  entries: (machine: MachineId = current): Record<string, string> =>
    Object.fromEntries(
      Object.entries({ ...window.localStorage } as Record<string, string>).flatMap(([key, value]) => {
        const name = localKey(key, machine);
        return name === null ? [] : [[name, value]];
      })
    ),
};

/** Base IndexedDB du disque d'un ordinateur. */
export const diskDatabase = (machine: MachineId = current): string => (machine === 'salon' ? 'mid-2000-pc-salon' : 'mid-2000-pc');
