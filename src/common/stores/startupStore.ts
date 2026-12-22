import { createSettingsStore } from './settingsStore';

/** Éléments du dossier « Démarrage » que l'Utilitaire de configuration système a désactivés, par nom de fichier. */
export const useStartupStore = createSettingsStore<{ disabled: string[] }>('mid-2000-pc-startup-v1', { disabled: [] });
