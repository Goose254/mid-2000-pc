import { create } from 'zustand';

import { onSessionReset } from '../session';
import { createSettingsStore } from '../stores/settingsStore';
import { tried } from '../tips/triedStore';
import { BASIC_MODES, ColorDepth, isSameSize, isSupportedRate } from './screenModes';
import type { ScreenSize } from './virtualScreen';

export interface ScreenSettings {
  /** Résolution ; `null` suit la fenêtre du navigateur. */
  size: ScreenSize | null;
  /** Celle de la carte VGA de secours. */
  basicSize: ScreenSize;
  bits: Exclude<ColorDepth, 4>;
  refresh: number;
  /** « Masquer les modes que ce moniteur ne peut pas afficher ». */
  hidesUnsupported: boolean;
}

/** Réglages de l'onglet « Paramètres », conservés d'une visite à l'autre. */
export const useScreenStore = createSettingsStore<ScreenSettings>('mid-2000-pc-screen-v1', {
  size: null,
  basicSize: BASIC_MODES[0],
  bits: 32,
  refresh: 60,
  hidesUnsupported: true,
});

/** Temps laissé pour garder les nouveaux réglages : si l'écran reste noir, les anciens reviennent. */
export const REVERT_MS = 15_000;

interface Trial {
  previous: ScreenSettings;
  deadline: number;
}

/** Réglages à l'essai, tant qu'ils ne sont pas confirmés. */
export const useScreenTrialStore = create<{ trial: Trial | null }>(() => ({ trial: null }));

/** Change d'écran ; un nouveau mode n'est enregistré qu'une fois confirmé : recharger la page rend l'ancien. */
export const changeScreen = (changes: Partial<ScreenSettings>): void => {
  const { settings, change } = useScreenStore.getState();
  const { trial } = useScreenTrialStore.getState();
  const next = { ...settings, ...changes };
  const isNewMode = !isSameSize(settings.size, next.size) || !isSameSize(settings.basicSize, next.basicSize) || settings.bits !== next.bits || settings.refresh !== next.refresh;
  if (!isNewMode && !trial) {
    change(changes);
    return;
  }
  useScreenStore.setState({ settings: next });
  if (!isSupportedRate(next.refresh)) tried('hors-frequence');
  if (isNewMode) useScreenTrialStore.setState({ trial: { previous: trial?.previous ?? settings, deadline: Date.now() + REVERT_MS } });
};

export const keepScreen = (): void => {
  useScreenStore.getState().change({});
  useScreenTrialStore.setState({ trial: null });
};

export const revertScreen = (): void => {
  const { trial } = useScreenTrialStore.getState();
  if (!trial) return;
  useScreenStore.setState({ settings: trial.previous });
  tried('resolution-compte-a-rebours');
  useScreenTrialStore.setState({ trial: null });
};

// Ce qui n'a pas été confirmé ne survit pas à la session.
onSessionReset(revertScreen);
