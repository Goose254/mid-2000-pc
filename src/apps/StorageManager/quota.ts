/** Espace accordé par le navigateur à tout le site. */
export interface Quota {
  /** Octets utilisés et accordés ; `null` si le navigateur ne les donne pas. */
  space: { used: number; granted: number } | null;
  /** À l'abri d'un nettoyage automatique ; `null` si le navigateur ne le dit pas. */
  isPersisted: boolean | null;
}

export const readQuota = async (): Promise<Quota> => {
  // `navigator.storage` n'existe que sur une page sécurisée.
  const { storage } = navigator as { storage?: StorageManager };
  const [estimate, isPersisted] = await Promise.all([
    storage?.estimate?.().catch(() => null) ?? null,
    storage?.persisted?.().catch(() => null) ?? null,
  ]);
  const { usage, quota } = estimate ?? {};
  return { space: usage !== undefined && quota ? { used: usage, granted: quota } : null, isPersisted };
};

/** Demande au navigateur de ne pas effacer le site de lui-même ; vrai s'il accepte. */
export const askPersistence = async (): Promise<boolean> => {
  const { storage } = navigator as { storage?: StorageManager };
  return (await storage?.persist?.().catch(() => false)) ?? false;
};
