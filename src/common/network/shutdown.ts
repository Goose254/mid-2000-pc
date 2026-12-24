/** Arrêt programmé, d'ici ou de l'autre ordinateur (`shutdown`). */
import { create } from 'zustand';
import { useSystemStore } from '../stores/systemStore';
import { removeStored, writeStored } from '../utils/storage';
import { tried } from '../tips/triedStore';
import type { Host } from './hosts';
import { LINK, onLinkChange } from './link';
import { currentMachine } from './machine';
import { PendingShutdown, readShutdown } from './power';

export const useShutdownStore = create<{ pending: PendingShutdown | null }>(() => ({ pending: null }));

const load = (): void => useShutdownStore.setState({ pending: readShutdown() });

export const watchShutdown = (): (() => void) => {
  load();
  return onLinkChange(LINK.shutdown, load);
};

/** Faux si un arrêt est déjà en cours. */
export const scheduleShutdown = (host: Host, shutdown: PendingShutdown): boolean => {
  if (readShutdown(host.id)) return false;
  writeStored(LINK.shutdown, shutdown, host.id);
  if (host.id !== currentMachine()) tried('arret-a-distance');
  if (host.id === currentMachine()) load();
  return true;
};

/** Faux si aucun arrêt n'était en cours. */
export const abortShutdown = (host: Host): boolean => {
  if (!readShutdown(host.id)) return false;
  removeStored(LINK.shutdown, host.id);
  if (host.id === currentMachine()) load();
  return true;
};

/** Le délai est écoulé : Windows s'arrête, sans demander leur avis aux programmes si c'est forcé. */
export const executeShutdown = ({ action, isForced }: PendingShutdown): void => {
  removeStored(LINK.shutdown);
  load();
  const system = useSystemStore.getState();
  if (isForced) useSystemStore.setState({ sessionRequest: action });
  else if (action === 'restart') system.requestRestart();
  else system.requestShutdown();
};
