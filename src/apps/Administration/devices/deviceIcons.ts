import type { DeviceClass } from '@/common/stores/deviceCatalog';
import AudioIcon from '@/assets/icons/device-audio.svg';
import ComputerIcon from '@/assets/icons/device-computer.svg';
import ControllerIcon from '@/assets/icons/device-controller.svg';
import DiskIcon from '@/assets/icons/device-disk.svg';
import DisplayIcon from '@/assets/icons/device-display.svg';
import FloppyIcon from '@/assets/icons/device-floppy.svg';
import KeyboardIcon from '@/assets/icons/device-keyboard.svg';
import LegacyIcon from '@/assets/icons/device-legacy.png';
import MouseIcon from '@/assets/icons/device-mouse.svg';
import NetworkIcon from '@/assets/icons/device-network.png';
import OpticalIcon from '@/assets/icons/device-optical.svg';
import PortIcon from '@/assets/icons/device-port.svg';
import ProcessorIcon from '@/assets/icons/device-processor.svg';
import UnknownIcon from '@/assets/icons/device-unknown.png';
import UsbIcon from '@/assets/icons/device-usb.svg';

export const CLASS_ICONS: Record<DeviceClass, string> = {
  audio: AudioIcon,
  computer: ComputerIcon,
  disks: DiskIcon,
  display: DisplayIcon,
  floppies: FloppyIcon,
  floppyControllers: ControllerIcon,
  ide: ControllerIcon,
  keyboards: KeyboardIcon,
  legacy: LegacyIcon,
  mice: MouseIcon,
  monitors: DisplayIcon,
  network: NetworkIcon,
  optical: OpticalIcon,
  ports: PortIcon,
  processors: ProcessorIcon,
  system: ComputerIcon,
  unknown: UnknownIcon,
  usb: UsbIcon,
};
