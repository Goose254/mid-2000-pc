import { useNetworkStore } from './networkStore';
import { createSettingsStore } from './settingsStore';

export type DeviceClass = 'network' | 'display' | 'keyboards' | 'optical' | 'disks' | 'monitors' | 'processors' | 'mice' | 'audio' | 'usb';

export interface Device {
  id: string;
  name: string;
  maker: string;
  class: DeviceClass;
  /** Windows en a besoin : il ne se désactive pas. */
  isVital?: boolean;
}

/** Périphériques de la machine, les mêmes que ceux qu'annonce le BIOS. */
export const DEVICES: Device[] = [
  { id: 'nic', name: 'NVIDIA nForce Networking Controller', maker: 'NVIDIA', class: 'network' },
  { id: 'gpu', name: 'NVIDIA GeForce 7800 GTX', maker: 'NVIDIA', class: 'display', isVital: true },
  { id: 'keyboard', name: 'Microsoft Natural Keyboard', maker: 'Microsoft', class: 'keyboards', isVital: true },
  { id: 'dvd', name: 'PLEXTOR DVDR PX-716A', maker: 'PLEXTOR', class: 'optical' },
  { id: 'disk', name: 'ST3120026AS', maker: 'Seagate', class: 'disks', isVital: true },
  { id: 'monitor', name: 'Plug and Play Monitor', maker: 'Microsoft', class: 'monitors', isVital: true },
  { id: 'cpu', name: 'AMD Athlon(tm) 64 Processor 4000+', maker: 'Advanced Micro Devices', class: 'processors', isVital: true },
  { id: 'mouse', name: 'Microsoft IntelliMouse Explorer', maker: 'Microsoft', class: 'mice', isVital: true },
  { id: 'sound-card', name: "Realtek AC'97 Audio", maker: 'Realtek', class: 'audio' },
  { id: 'usb-hub', name: 'NVIDIA nForce4 USB Root Hub', maker: 'NVIDIA', class: 'usb' },
];

/** Périphériques désactivés ; la carte réseau, elle, suit la connexion au réseau local. */
export const useDevicesStore = createSettingsStore<{ disabled: string[] }>('mid-2000-pc-devices-v1', { disabled: [] });

export const setDeviceEnabled = (id: string, isEnabled: boolean): void => {
  if (id === 'nic') {
    useNetworkStore.getState().change({ isLanEnabled: isEnabled });
    return;
  }
  const { settings, change } = useDevicesStore.getState();
  const others = settings.disabled.filter((other) => other !== id);
  change({ disabled: isEnabled ? others : [...others, id] });
};
