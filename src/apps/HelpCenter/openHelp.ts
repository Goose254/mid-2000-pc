import { useAppsStore } from '@/common/stores/appsStore';

export interface HelpLaunchArgs {
  /** Identifiant d'une rubrique (`topics/*.html`). */
  topic?: string;
}

/** Ouvre le Centre d'aide et de support, sur une rubrique ou sur l'accueil. */
export const openHelp = (topic?: string): void =>
  void useAppsStore.getState().launchApp('helpctr.exe', { topic } satisfies HelpLaunchArgs);
