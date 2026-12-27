/** Les ordinateurs que l'on peut ouvrir ici, et comment chacun prend un onglet du navigateur. */
import { useEffect, useState } from 'react';

import { hostInfo } from '@/common/network/hosts';
import { GUESTS } from '@/common/guests/guests';
import { currentMachine, isGuest, MachineId, MACHINES } from '@/common/network/machine';
import { machinePower } from '@/common/network/power';
import { openMachines } from '@/common/network/presence';
import { tried } from '@/common/tips/triedStore';

/**
 * `here` : c'est celui-ci ; `open` : un onglet le montre ; `on` : allumé, personne
 * devant ; `off` : éteint ; `gone` : son propriétaire l'a repris.
 */
export type ComputerState = 'here' | 'open' | 'on' | 'off' | 'gone';

export interface Computer {
  id: MachineId;
  name: string;
  state: ComputerState;
}

const IDS = Object.keys(MACHINES) as MachineId[];

const stateOf = (id: MachineId, open: MachineId[]): ComputerState => {
  if (id === currentMachine()) return 'here';
  if (open.includes(id)) return 'open';
  if (isGuest(id) && !GUESTS[id].readVisit().isHere) return 'gone';
  // Les autres s'éteignent avec leur page, même quand elle n'a pas eu le temps de le dire.
  return id === 'salon' && machinePower(id) !== 'off' ? 'on' : 'off';
};

export const listComputers = (open: MachineId[]): Computer[] => IDS.map((id) => ({ id, name: hostInfo(id).name, state: stateOf(id, open) }));

/** Un onglet se ferme sans prévenir les autres : on regarde de temps en temps. */
const LOOK_MS = 1000;

export const useComputers = (): Computer[] => {
  const [computers, setComputers] = useState(() => listComputers([]));
  useEffect(() => {
    let isCurrent = true;
    const look = async () => {
      const next = listComputers(await openMachines());
      if (isCurrent) setComputers((former) => (JSON.stringify(former) === JSON.stringify(next) ? former : next));
    };
    void look();
    const timer = window.setInterval(() => void look(), LOOK_MS);
    window.addEventListener('storage', look);
    return () => {
      isCurrent = false;
      window.clearInterval(timer);
      window.removeEventListener('storage', look);
    };
  }, []);
  return computers;
};

/** Onglets ouverts par cette page. */
const tabs = new Map<MachineId, Window>();

/** Ordinateur que montre un onglet ; `null` s'il est fermé, encore vide ou parti ailleurs. */
const machineIn = (tab: Window): MachineId | null => {
  try {
    if (tab.closed || tab.location.origin !== window.location.origin || tab.location.pathname !== window.location.pathname) return null;
    const asked = new URLSearchParams(tab.location.search).get('pc');
    return IDS.find((id) => id === asked) ?? 'bureau';
  } catch {
    return null;
  }
};

/** Onglet d'un ordinateur, si cette page l'a ouvert ou a été ouverte par lui. */
const tabOf = (id: MachineId): Window | undefined => [tabs.get(id), window.opener as Window | null].find((tab): tab is Window => !!tab && machineIn(tab) === id);

const addressOf = (id: MachineId): string => new URL(window.location.pathname + (id === 'bureau' ? '' : `?pc=${id}`), window.location.origin).href;

/** `shown` : son onglet, déjà ouvert, passe devant ; les suivants sont des échecs. */
export type Opening = 'opened' | 'shown' | 'elsewhere' | 'blocked' | 'failed';

/** Montre l'onglet d'un ordinateur déjà ouvert. */
export const showComputer = (id: MachineId): boolean => {
  const tab = tabOf(id);
  tab?.focus();
  return tab !== undefined;
};

/** Le temps qu'un onglet fermé rende son ordinateur. */
const CLOSING_MS = 3000;

const untilClosed = async (id: MachineId): Promise<void> => {
  const start = Date.now();
  while ((await openMachines()).includes(id) && Date.now() - start < CLOSING_MS) await new Promise((resolve) => window.setTimeout(resolve, 50));
};

/** À appeler dans le clic même : le navigateur n'ouvre un onglet que là. */
export const openComputer = async ({ id, name, state }: Computer): Promise<Opening> => {
  const guest = isGuest(id) ? GUESTS[id] : null;
  const { isHere, isPrepared } = guest?.readVisit() ?? { isHere: true, isPrepared: true };
  // Une visite finie reste à l'écran jusqu'à ce qu'on la ferme : la suivante prend sa place.
  const former = isHere && !isPrepared ? tabOf(id) : undefined;
  if (!former && showComputer(id)) return 'shown';
  if (!former && state === 'open') return 'elsewhere';
  const isReady = !guest || isPrepared;
  const tab = window.open(isReady ? addressOf(id) : '', '_blank');
  if (!tab) return 'blocked';
  tabs.set(id, tab);
  if (!isReady) {
    tab.document.title = name;
    tab.document.documentElement.style.background = '#000';
    former?.close();
    if (former) await untilClosed(id);
    const outcome = await guest.prepare();
    if (outcome !== 'ready') {
      tab.close();
      return outcome === 'inUse' ? 'elsewhere' : 'failed';
    }
    tab.location.replace(addressOf(id));
  }
  tried('autre-ordinateur');
  if (id === 'josette') tried('pc-josette-brancher');
  return 'opened';
};
