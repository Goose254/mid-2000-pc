import { useState } from 'react';
import type { SettingsStore } from '@/common/stores/settingsStore';

/** Copie de travail d'un store de réglages, pour une feuille de propriétés : « Appliquer » l'enregistre. */
export const useSettingsDraft = <T extends object>(store: SettingsStore<T>) => {
  const { settings, change } = store();
  const [draft, setDraft] = useState(settings);
  return {
    draft,
    edit: (changes: Partial<T>) => setDraft((current) => ({ ...current, ...changes })),
    hasChanges: (Object.keys(draft) as (keyof T)[]).some((key) => draft[key] !== settings[key]),
    apply: () => change(draft),
  };
};
