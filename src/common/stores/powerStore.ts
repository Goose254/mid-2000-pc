import { createSettingsStore } from './settingsStore';

/** Les modes fournis ont un nom traduit, ceux de l'utilisateur portent le leur. */
export type BuiltInScheme = 'desktop' | 'laptop' | 'presentation' | 'alwaysOn' | 'minimal';

/** Alimentation : attentes en minutes, 0 pour « Jamais ». */
export interface PowerSettings {
  scheme: string;
  schemes: Record<string, PowerDelays>;
  monitorOff: number;
  disksOff: number;
  standby: number;
  showTrayIcon: boolean;
  /** Demander le mot de passe au retour de veille. */
  askPassword: boolean;
  hibernation: boolean;
}

export type PowerDelays = Pick<PowerSettings, 'monitorOff' | 'disksOff' | 'standby'>;

export const POWER_SCHEMES: Record<BuiltInScheme, PowerDelays> = {
  desktop: { monitorOff: 20, disksOff: 0, standby: 0 },
  laptop: { monitorOff: 15, disksOff: 30, standby: 20 },
  presentation: { monitorOff: 0, disksOff: 0, standby: 0 },
  alwaysOn: { monitorOff: 20, disksOff: 0, standby: 0 },
  minimal: { monitorOff: 15, disksOff: 0, standby: 0 },
};

export const usePowerStore = createSettingsStore<PowerSettings>('mid-2000-pc-power-v1', {
  scheme: 'desktop',
  schemes: POWER_SCHEMES,
  ...POWER_SCHEMES.desktop,
  showTrayIcon: false,
  askPassword: true,
  hibernation: true,
});
