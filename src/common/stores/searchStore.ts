import { createSettingsStore } from './settingsStore';

export type SearchCharacterId = 'dog' | 'wizard' | 'courtney' | 'earl';

/** Personnage de l'Assistant Recherche ; `null` : on cherche sans compagnie. */
export const useSearchStore = createSettingsStore<{ character: SearchCharacterId | null }>('mid-2000-pc-search-v1', { character: 'dog' });
