import { createSettingsStore } from '@/common/stores/settingsStore';
import { tried } from '@/common/tips/triedStore';
import type { SharewareId } from './catalog';

interface Licences {
  owned: SharewareId[];
  /** « Tout débloquer », pour qui préfère ne pas jouer. */
  unlocksAll: boolean;
}

export const useLicencesStore = createSettingsStore<Licences>('mid-2000-pc-licences-v1', { owned: [], unlocksAll: false });

const holds = ({ owned, unlocksAll }: Licences, id: SharewareId): boolean => unlocksAll || owned.includes(id);

export const hasLicence = (id: SharewareId): boolean => holds(useLicencesStore.getState().settings, id);
export const useLicence = (id: SharewareId): boolean => useLicencesStore(({ settings }) => holds(settings, id));

/** La case « Tout débloquer », où qu'elle soit cochée. */
export const unlockAll = (unlocksAll: boolean): void => {
  useLicencesStore.getState().change({ unlocksAll });
  if (unlocksAll) tried('tout-debloquer');
};

/** « ?tout=1 » à la fin de l'adresse du site : toutes les licences, sans jouer. */
export const unlockFromAddress = (): void => {
  const address = new URL(window.location.href);
  if (address.searchParams.get('tout') !== '1') return;
  unlockAll(true);
  // Une seule fois : la case décochée le reste quand on recharge la page.
  address.searchParams.delete('tout');
  window.history.replaceState(null, '', address.pathname + address.search);
};

export const grantLicence = (id: SharewareId): void => {
  const { settings, change } = useLicencesStore.getState();
  if (!settings.owned.includes(id)) change({ owned: [...settings.owned, id] });
  tried('licence-echanger');
};
