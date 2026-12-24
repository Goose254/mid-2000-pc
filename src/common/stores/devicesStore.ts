import { useMemo } from 'react';
import { create } from 'zustand';

import type { DriverInfo } from '../drivers/inf';
import { tried } from '../tips/triedStore';
import { Device, DEVICES } from './deviceCatalog';
import { useNetworkStore } from './networkStore';
import { createSettingsStore } from './settingsStore';

export { DEVICES } from './deviceCatalog';
export type { Device, DeviceClass } from './deviceCatalog';

/** Cases de « Gestion de l'alimentation » : s'éteindre, réveiller l'ordinateur. */
interface DevicePower {
  off: boolean;
  wake: boolean;
}

/** Pilote installé à la place de celui d'origine. */
export interface InstalledDriver extends DriverInfo {
  isSigned: boolean;
}

interface DevicesSettings {
  disabled: string[];
  removed: string[];
  power: Record<string, DevicePower>;
  /** Pilotes remplacés ; `null` : supprimé. Absent, c'est celui d'origine. */
  drivers: Record<string, InstalledDriver | null>;
  /** Ce que « Revenir à la version précédente » remet. */
  previous: Record<string, InstalledDriver>;
  /** Pilotes changés depuis le dernier démarrage réussi. */
  untested: string[];
  /** Un pilote a arrêté Windows pendant qu'il démarrait. */
  hasStopped: boolean;
}

/** Périphériques désactivés ou désinstallés, et leurs pilotes ; la carte réseau, elle, suit la connexion au réseau local. */
export const useDevicesStore = createSettingsStore<DevicesSettings>('mid-2000-pc-devices-v1', {
  disabled: [],
  removed: [],
  power: {},
  drivers: {},
  previous: {},
  untested: [],
  hasStopped: false,
});

/** Ce que Windows a constaté en démarrant ; rien n'en est gardé. */
export const useDeviceStatusStore = create<{
  /** Pilotes que Windows n'a pas pu charger : leur fichier manque. */
  failed: string[];
  /** Matériel qui attend un redémarrage. */
  needsRestart: string[];
  /** Le pilote graphique n'est pas chargé : carte VGA de secours. */
  hasBasicVideo: boolean;
}>(() => ({ failed: [], needsRestart: [], hasBasicVideo: false }));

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
  if (!isEnabled) tried('desactiver-lecteur-cd');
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

/** Pilote d'un périphérique ; `null` s'il n'en a pas. */
export const driverOf = (device: Device, drivers = useDevicesStore.getState().settings.drivers): InstalledDriver | null => {
  const installed = drivers[device.id];
  return installed === undefined ? { ...device.driver, isSigned: true } : installed;
};

/** Pourquoi un périphérique ne marche pas, avec les numéros du Gestionnaire de périphériques. */
export type DeviceProblem = 14 | 22 | 28 | 39;

type Status = Pick<ReturnType<typeof useDeviceStatusStore.getState>, 'failed' | 'needsRestart'>;

export const problemOf = (id: string, disabled: string[], drivers: DevicesSettings['drivers'], { failed, needsRestart }: Status): DeviceProblem | null => {
  if (disabled.includes(id)) return 22;
  if (needsRestart.includes(id)) return 14;
  if (drivers[id] === null) return 28;
  return failed.includes(id) ? 39 : null;
};

/** Problème de chaque périphérique qui en a un. */
export const useDeviceProblems = (): Record<string, DeviceProblem> => {
  const disabled = useDisabledDevices();
  const drivers = useDevicesStore((state) => state.settings.drivers);
  const status = useDeviceStatusStore();
  return useMemo(
    () => Object.fromEntries(DEVICES.flatMap(({ id }) => {
      const problem = problemOf(id, disabled, drivers, status);
      return problem ? [[id, problem]] : [];
    })),
    [disabled, drivers, status]
  );
};

/** Un matériel rend-il service ? Il lui faut un pilote, et que ce à quoi il est relié marche aussi. */
export const isDeviceWorking = (id: string): boolean => {
  const { disabled, drivers } = useDevicesStore.getState().settings;
  const { isLanEnabled } = useNetworkStore.getState().settings;
  const problem = problemOf(id, isLanEnabled ? disabled : [...disabled, 'nic'], drivers, useDeviceStatusStore.getState());
  // En attente d'un redémarrage, il marche encore comme avant.
  if (problem && problem !== 14) return false;
  const parent = DEVICES.find((device) => device.id === id)?.parent;
  return !parent || isDeviceWorking(parent);
};

/** Un matériel tel que Windows le montre : avec le pilote installé, ou sans nom s'il n'en a pas. */
export const installedDevice = (device: Device, drivers: DevicesSettings['drivers']): Device => {
  const driver = drivers[device.id];
  if (driver === undefined) return device;
  return driver ? { ...device, driver } : { ...device, class: 'unknown', files: [], service: undefined, driver: { provider: '', date: '', version: '' } };
};
