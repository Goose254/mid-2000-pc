import { driverOf, DEVICES, useDevicesStore, useDeviceStatusStore } from '../stores/devicesStore';
import { useSystemStore } from '../stores/systemStore';
import { ColorDepth, SAFE_MODE } from './screenModes';
import { useScreenStore } from './screenStore';
import type { ScreenSize } from './virtualScreen';

interface CurrentScreen {
  /** `null` : la taille de la fenêtre du navigateur. */
  size: ScreenSize | null;
  bits: ColorDepth;
  /** Carte VGA de secours : ni la bonne résolution, ni les couleurs. */
  isBasic: boolean;
  /** Le pilote graphique connaît les écrans larges. */
  isWide: boolean;
}

/** Premier pilote qui les propose. */
const WIDE_SINCE = '2005-12-01';

/** L'écran tel que l'affiche la carte graphique, avec le pilote qu'elle a. */
export const useCurrentScreen = (): CurrentScreen => {
  const { size, basicSize, bits } = useScreenStore((state) => state.settings);
  const isDisabled = useDevicesStore((state) => state.settings.disabled.includes('gpu'));
  const hasBasicVideo = useDeviceStatusStore((state) => state.hasBasicVideo);
  const isSafeMode = useSystemStore((state) => state.isSafeMode);
  const drivers = useDevicesStore((state) => state.settings.drivers);
  const driver = driverOf(DEVICES.find(({ id }) => id === 'gpu')!, drivers);
  if (isSafeMode) return { size: SAFE_MODE, bits: 32, isBasic: true, isWide: false };
  if (hasBasicVideo || isDisabled) return { size: basicSize, bits: 4, isBasic: true, isWide: false };
  return { size, bits, isBasic: false, isWide: driver !== null && driver.date >= WIDE_SINCE };
};
