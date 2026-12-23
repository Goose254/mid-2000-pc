import { createSettingsStore } from '@/common/stores/settingsStore';

/** Onglet « Enregistrement » du graveur : écriture permise, vitesse, éjection une fois gravé. */
export const useRecordingStore = createSettingsStore<{ isEnabled: boolean; speed: string; ejects: boolean }>('mid-2000-pc-recording-v1', {
  isEnabled: true,
  speed: 'max',
  ejects: true,
});
