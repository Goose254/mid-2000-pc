import { createSettingsStore } from './settingsStore';

/** « Stratégies » des lecteurs de disque. */
interface DiskPolicies {
  /** Cache d'écriture du disque dur. */
  hasDiskCache: boolean;
  /** Clé USB « optimisée pour les performances » : Windows garde un moment ce qu'il doit y écrire. */
  isKeyCached: boolean;
}

export const useDiskPolicyStore = createSettingsStore<DiskPolicies>('mid-2000-pc-disk-policies-v1', { hasDiskCache: true, isKeyCached: false });
