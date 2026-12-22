/** Présentation du Contrôle du volume : contrôles montrés, niveaux d'enregistrement. */
import { createSettingsStore } from '@/common/stores/settingsStore';

export const RECORDING_LINES = ['microphone', 'lineIn', 'cdIn', 'mixOut'] as const;
export type RecordingLine = (typeof RECORDING_LINES)[number];

export type MixerMode = 'playback' | 'recording';

export interface MixerSettings {
  mode: MixerMode;
  /** Contrôles masqués, par leur nom. */
  hidden: string[];
  showsAdvanced: boolean;
  /** Seule entrée enregistrée. */
  source: RecordingLine;
  recording: Record<RecordingLine, { volume: number; balance: number }>;
}

const LEVEL = { volume: 0.6, balance: 0 };

export const useMixerStore = createSettingsStore<MixerSettings>('mid-2000-pc-mixer-v1', {
  mode: 'playback',
  hidden: [],
  showsAdvanced: false,
  source: 'microphone',
  recording: { microphone: LEVEL, lineIn: LEVEL, cdIn: LEVEL, mixOut: LEVEL },
});
