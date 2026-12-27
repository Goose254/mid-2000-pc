import { onLinkChange } from '@/common/network/link';
import { currentMachine, isGuest } from '@/common/network/machine';
import type { Friend } from '@/common/stores/contactsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { readStored, writeStored } from '@/common/utils/storage';

/** Gestes dont la page perso profite un moment. */
export type Moment = 'start' | 'defrag' | 'mail';

interface Tried {
  /** Première fois de chaque astuce de l'inventaire, à l'heure réelle : l'horloge de Windows se règle, pas celle-ci. */
  tried: Record<string, number>;
  /** Dernière fois de chaque geste. */
  moments: Partial<Record<Moment, number>>;
  /** Amis qui viennent de recevoir l'adresse de la page perso, en chemin. */
  guests: Friend[];
}

const STORAGE_KEY = 'mid-2000-pc-tried-v1';
const NOTHING: Tried = { tried: {}, moments: {}, guests: [] };

export const useTriedStore = createSettingsStore<Tried>(STORAGE_KEY, NOTHING);

/** Retient qu'une astuce de l'inventaire vient d'être essayée ; la première fois seulement. */
export const tried = (id: string): void => {
  const { settings, change } = useTriedStore.getState();
  if (id in settings.tried) return;
  change({ tried: { ...settings.tried, [id]: Date.now() } });
  // Devant l'ordinateur de quelqu'un d'autre, c'est toujours vous qui essayez : votre liste le retient.
  if (!isGuest(currentMachine())) return;
  const own = { ...NOTHING, ...(readStored(STORAGE_KEY, 'bureau') as Partial<Tried> | null) };
  if (!(id in own.tried)) writeStored(STORAGE_KEY, { ...own, tried: { ...own.tried, [id]: Date.now() } }, 'bureau');
};

/** À appeler au démarrage : ce que l'on essaie sur l'ordinateur de quelqu'un d'autre, ouvert à côté, arrive aussitôt ici. */
export const followTried = (): void =>
  void onLinkChange(STORAGE_KEY, () => useTriedStore.setState(({ settings }) => ({ settings: { ...settings, ...(readStored(STORAGE_KEY) as Partial<Tried> | null) } })));

export const triedCount = (): number => Object.keys(useTriedStore.getState().settings.tried).length;

/** Astuces essayées, la plus récente en tête. */
export const lastTried = (): string[] => {
  const { tried } = useTriedStore.getState().settings;
  return Object.keys(tried).sort((one, other) => tried[other] - tried[one]);
};

export const noteMoment = (moment: Moment): void => {
  const { settings, change } = useTriedStore.getState();
  change({ moments: { ...settings.moments, [moment]: Date.now() } });
};

export const noteGuest = (friend: Friend): void => {
  const { settings, change } = useTriedStore.getState();
  if (!settings.guests.includes(friend)) change({ guests: [...settings.guests, friend] });
};
