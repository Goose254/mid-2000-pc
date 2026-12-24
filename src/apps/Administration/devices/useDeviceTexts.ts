import { useTranslation } from 'react-i18next';

import type { Device } from '@/common/stores/deviceCatalog';
import { findDevice } from './deviceTree';

/** Noms affichés d'un périphérique : un produit garde le sien, un matériel standard se traduit. */
export const useDeviceTexts = () => {
  const { t, i18n } = useTranslation('Administration', { keyPrefix: 'devices' });
  const nameOf = ({ id, name }: Device): string => t(`names.${id}`, { defaultValue: name });
  return {
    nameOf,
    classOf: (name: string): string => t(`class.${name}`),
    makerOf: (device: Device): string => device.maker ?? t(`makers.${device.class}`, { defaultValue: t('unknown') }),
    dateOf: ({ driver }: Device): string => new Date(`${driver.date}T00:00:00`).toLocaleDateString(i18n.language),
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
