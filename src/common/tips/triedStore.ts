import type { Friend } from '@/common/stores/contactsStore';
import { createSettingsStore } from '@/common/stores/settingsStore';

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

export const useTriedStore = createSettingsStore<Tried>('mid-2000-pc-tried-v1', { tried: {}, moments: {}, guests: [] });

/** Retient qu'une astuce de l'inventaire vient d'être essayée ; la première fois seulement. */
export const tried = (id: string): void => {
  const { settings, change } = useTriedStore.getState();
  if (!(id in settings.tried)) change({ tried: { ...settings.tried, [id]: Date.now() } });
};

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
