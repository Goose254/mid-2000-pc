import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Device } from '@/common/stores/deviceCatalog';
import { installedDevice, useDevicesStore } from '@/common/stores/devicesStore';
import { usePortsStore } from '@/common/stores/portsStore';
import { findDevice } from './deviceTree';

/** Noms affichés d'un périphérique : un produit garde le sien, un matériel standard se traduit. */
export const useDeviceTexts = () => {
  const { t, i18n } = useTranslation('Administration', { keyPrefix: 'devices' });
  const ports = usePortsStore((state) => state.settings);
  /** « (COM1) » devient « (COM3) » si le port a changé de numéro. */
  const numbered = (id: string, name: string): string => (id === 'com1' || id === 'lpt1' ? name.replace(/\d+\)$/, `${ports[id].number})`) : name);
  // Sans pilote, Windows ne connaît que la sorte de matériel.
  const nameOf = ({ id, name, class: kind }: Device): string => (kind === 'unknown' ? t(`unnamed.${id}`, { defaultValue: t('unnamed.other') }) : numbered(id, t(`names.${id}`, { defaultValue: name })));
  const dayOf = (iso: string): string => new Date(`${iso}T00:00:00`).toLocaleDateString(i18n.language);
  return {
    nameOf,
    dayOf,
    classOf: (name: string): string => t(`class.${name}`),
    makerOf: (device: Device): string => (device.class === 'unknown' ? t('unknown') : (device.maker ?? t(`makers.${device.class}`, { defaultValue: t('unknown') }))),
    dateOf: ({ driver }: Device): string => (driver.date ? dayOf(driver.date) : t('driver.unavailable')),
    locationOf: ({ location, parent }: Device): string => {
      if (location === 'ide') return t('location.channel', { value: 0 });
      if (location) {
        const [bus, slot, functionNumber] = location.split(',');
        return t('location.pci', { bus, slot, functionNumber });
      }
      return parent ? t('location.on', { name: nameOf(findDevice(parent)!) }) : t('unknown');
    },
  };
};

/** Un périphérique avec le pilote qu'il a maintenant. */
export const useInstalledDevice = (device: Device): Device => {
  const drivers = useDevicesStore((state) => state.settings.drivers);
  return useMemo(() => installedDevice(device, drivers), [device, drivers]);
};
