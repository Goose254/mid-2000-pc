/**
 * Les deux ordinateurs de la maison, et ceux des autres : Mamie Josette confie le
 * sien pour le faire réparer (`src/josette`), Kévin vous laisse sa place devant le
 * sien (`src/kevin`). Une page est l'un d'eux : chacun a son disque, ses comptes et
 * ses réglages, rangés à part dans le navigateur.
 */
export const GUEST_IDS = ['josette', 'kevin'] as const;
export type GuestId = (typeof GUEST_IDS)[number];
export type MachineId = 'bureau' | 'salon' | GuestId;

export const isGuest = (machine: MachineId): machine is GuestId => (GUEST_IDS as readonly string[]).includes(machine);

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
  josette: { name: 'JOSETTE', address: '192.168.1.12', isProfessional: false },
  kevin: { name: 'KEVIN', address: '192.168.0.38', isProfessional: false },
};

let current: MachineId = 'bureau';

export const currentMachine = (): MachineId => current;
export const otherMachine = (): MachineId => (current === 'bureau' ? 'salon' : 'bureau');
/** Ordinateurs que celui-ci peut voir sur le réseau, lui d'abord. Ceux des autres n'ont ici qu'une prise pour Internet. */
export const neighbours = (): MachineId[] => (isGuest(current) ? [current] : [current, otherMachine()]);
export const localAddress = (): string => MACHINES[current].address;

/** À appeler avant de lire quoi que ce soit : les stores se remplissent dès qu'ils sont chargés. */
export const setMachine = (machine: MachineId): void => {
  current = machine;
};

/** Clés des autres ordinateurs dans le `localStorage` ; celles du premier n'ont pas de préfixe. */
const scope = (machine: MachineId) => (machine === 'bureau' ? '' : `${machine}/`);
const OTHER_SCOPES = (Object.keys(MACHINES) as MachineId[]).map(scope).filter(Boolean);

/** Nom, pour cet ordinateur, d'une clé du navigateur ; `null` si elle est à un autre. */
export const localKey = (key: string, machine: MachineId = current): string | null => {
  const prefix = scope(machine);
  if (prefix) return key.startsWith(prefix) ? key.slice(prefix.length) : null;
  return OTHER_SCOPES.some((other) => key.startsWith(other)) ? null : key;
};

/** Ordinateur à qui est une clé du navigateur. */
export const machineOfKey = (key: string): MachineId => (Object.keys(MACHINES) as MachineId[]).find((machine) => localKey(key, machine) !== null)!;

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
export const diskDatabase = (machine: MachineId = current): string => (machine === 'bureau' ? 'mid-2000-pc' : `mid-2000-pc-${machine}`);
