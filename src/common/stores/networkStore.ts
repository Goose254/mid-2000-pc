import { useSyncExternalStore } from 'react';
import { createSettingsStore } from './settingsStore';

export interface NetworkSettings {
  /** « Connexion au réseau local » activée. */
  isLanEnabled: boolean;
  /** Icône dans la zone de notification. */
  showTrayIcon: boolean;
}

export const useNetworkStore = createSettingsStore<NetworkSettings>('mid-2000-pc-network-v1', {
  isLanEnabled: true,
  showTrayIcon: true,
});

const subscribe = (listener: () => void) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

/** Y a-t-il un réseau, dans la simulation comme sur le vrai ordinateur ? */
export const isOnline = (): boolean => useNetworkStore.getState().settings.isLanEnabled && navigator.onLine !== false;

/** `connected`, `unplugged` (le vrai ordinateur est hors ligne) ou `disabled`. */
export type LanStatus = 'connected' | 'unplugged' | 'disabled';

export const useLanStatus = (): LanStatus => {
  const isEnabled = useNetworkStore((state) => state.settings.isLanEnabled);
  const hasNetwork = useSyncExternalStore(subscribe, () => navigator.onLine);
  if (!isEnabled) return 'disabled';
  return hasNetwork ? 'connected' : 'unplugged';
};
