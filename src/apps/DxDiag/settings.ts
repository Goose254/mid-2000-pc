import { createSettingsStore } from '@/common/stores/settingsStore';

export type Acceleration = 'draw' | 'direct3d' | 'agp' | 'music';
export type VoiceResult = 'notRun' | 'passed' | 'failed';

interface DxDiagSettings {
  /** Vérifier les signatures des pilotes ; `null` tant que la question n'a pas été posée. */
  checksWhql: boolean | null;
  /** Accélérations matérielles désactivées. */
  disabled: Acceleration[];
  /** Accélération du son, de 0 (aucune) à 3 (complète). */
  soundLevel: number;
  /** Fréquence imposée à DirectDraw, ou `null`. */
  refresh: number | null;
  voice: { full: VoiceResult; half: VoiceResult; mic: VoiceResult };
}

export const NO_VOICE_TEST: DxDiagSettings['voice'] = { full: 'notRun', half: 'notRun', mic: 'notRun' };

/** Réglages de DirectX : ils valent pour tous les programmes, donc survivent à la fenêtre. */
export const useDxDiagStore = createSettingsStore<DxDiagSettings>('mid-2000-pc-dxdiag-v1', {
  checksWhql: null,
  disabled: [],
  soundLevel: 3,
  refresh: null,
  voice: NO_VOICE_TEST,
});

/** Accélérations vraiment actives : sans DirectDraw, Direct3D n'est plus disponible. */
export const isAccelerated = (id: Acceleration, disabled: Acceleration[]): boolean =>
  !disabled.includes(id) && !(disabled.includes('draw') && (id === 'direct3d' || id === 'agp'));

export const isValidRefresh = (value: string): boolean => /^\d+$/.test(value) && Number(value) >= 40 && Number(value) <= 120;
