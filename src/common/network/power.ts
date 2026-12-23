import type { BootStage } from '@/App';
import { readStored, writeStored } from '../utils/storage';
import { LINK } from './link';
import { MachineId } from './machine';

/** `busy` : allumé, mais sans Windows (BIOS, MS-DOS, installation...). */
export type Power = 'up' | 'booting' | 'busy' | 'off';

export interface PowerRecord {
  power: Power;
  since: number;
  /** Compte dont la session est ouverte. */
  userName: string | null;
}

export interface PendingShutdown {
  action: 'shutdown' | 'restart';
  /** Heure réelle : les horloges des deux ordinateurs peuvent différer. */
  deadline: number;
  comment: string;
  /** Ordinateur et compte qui l'ont demandé. */
  by: string;
  isForced: boolean;
}

/** Temps que met Windows à revenir, sans personne devant l'écran. */
const BOOT_MS = 45_000;
/** Au-delà, un arrêt programmé a eu lieu, même si aucune page n'était là pour le montrer. */
const LATE_MS = 5_000;

const UP: BootStage[] = ['logon', 'windows-splash-screen', 'desktop', 'logoff'];
const BOOTING: BootStage[] = ['bios', 'boot', 'windows-boot'];

export const powerOf = (stage: BootStage): Power => {
  if (UP.includes(stage)) return 'up';
  if (BOOTING.includes(stage)) return 'booting';
  return stage === 'poweroff' ? 'off' : 'busy';
};

/** État d'un ordinateur d'après ce qu'il a laissé, qu'une page le montre ou non. */
export const effectivePower = (record: PowerRecord, shutdown: PendingShutdown | null, now: number): Power => {
  if (record.power === 'booting') return now - record.since >= BOOT_MS ? 'up' : 'booting';
  if (record.power !== 'up' || !shutdown) return record.power;
  const late = now - shutdown.deadline;
  if (late < LATE_MS) return 'up';
  if (shutdown.action === 'shutdown') return 'off';
  return late >= BOOT_MS ? 'up' : 'booting';
};

/** SALON est resté allumé dans la pièce d'à côté ; l'autre s'éteint avec sa page. */
export const readPower = (machine: MachineId): PowerRecord =>
  (readStored(LINK.power, machine) as PowerRecord | null) ?? { power: machine === 'salon' ? 'up' : 'off', since: 0, userName: null };

export const readShutdown = (machine?: MachineId): PendingShutdown | null => readStored(LINK.shutdown, machine) as PendingShutdown | null;

export const machinePower = (machine: MachineId): Power => effectivePower(readPower(machine), readShutdown(machine), Date.now());

export const reportPower = (power: Power, userName: string | null): void =>
  writeStored(LINK.power, { power, since: Date.now(), userName: power === 'up' ? userName : null } satisfies PowerRecord);
