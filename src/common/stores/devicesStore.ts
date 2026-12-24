import { useMemo } from 'react';

import { useNetworkStore } from './networkStore';
import { createSettingsStore } from './settingsStore';

export { DEVICES } from './deviceCatalog';
export type { Device, DeviceClass } from './deviceCatalog';

/** Cases de « Gestion de l'alimentation » : s'éteindre, réveiller l'ordinateur. */
interface DevicePower {
  off: boolean;
  wake: boolean;
}

/** Périphériques désactivés ou désinstallés ; la carte réseau, elle, suit la connexion au réseau local. */
export const useDevicesStore = createSettingsStore<{ disabled: string[]; removed: string[]; power: Record<string, DevicePower> }>('mid-2000-pc-devices-v1', {
  disabled: [],
  removed: [],
  power: {},
});

export const setDevicePower = (id: string, power: DevicePower): void => {
  const { settings, change } = useDevicesStore.getState();
  change({ power: { ...settings.power, [id]: power } });
};

/** Identifiants de tout ce qui est désactivé, carte réseau comprise. */
export const useDisabledDevices = (): string[] => {
  const disabled = useDevicesStore((state) => state.settings.disabled);
  const isLanEnabled = useNetworkStore((state) => state.settings.isLanEnabled);
  return useMemo(() => (isLanEnabled ? disabled : [...disabled, 'nic']), [disabled, isLanEnabled]);
};

export const setDeviceEnabled = (id: string, isEnabled: boolean): void => {
  if (id === 'nic') {
    useNetworkStore.getState().change({ isLanEnabled: isEnabled });
    return;
  }
  const { settings, change } = useDevicesStore.getState();
  const others = settings.disabled.filter((other) => other !== id);
  change({ disabled: isEnabled ? others : [...others, id] });
};

/** Désinstallé, un périphérique ne sert plus, jusqu'à ce que Windows le retrouve. */
export const removeDevice = (id: string): void => {
  setDeviceEnabled(id, false);
  const { settings, change } = useDevicesStore.getState();
  change({ removed: [...settings.removed.filter((other) => other !== id), id] });
};

/** Plug-and-Play : ce qui est branché se réinstalle, à la demande ou au démarrage. */
export const detectDevices = (): void => {
  const { settings, change } = useDevicesStore.getState();
  if (settings.removed.length === 0) return;
  settings.removed.forEach((id) => setDeviceEnabled(id, true));
  change({ removed: [] });
};
