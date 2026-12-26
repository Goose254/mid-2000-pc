import { create } from 'zustand';
import type { SettingsState } from '../stores/settingsStore';
import { readStored, writeStored } from '../utils/storage';

export const MACHINE_NOISE_KEY = 'mid-2000-pc-machine-noise-v1';

export interface MachineNoiseSettings {
  isOn: boolean;
  /** De 0 à 1. Le volume de Windows n'y change rien : un ventilateur n'obéit pas au mélangeur. */
  level: number;
}

const DEFAULTS: MachineNoiseSettings = { isOn: true, level: 0.5 };

/** Le réglage est à la personne assise devant l'écran, pas à un ordinateur : tous le lisent chez PC-2005. */
const OWNER = 'bureau';
const read = (): MachineNoiseSettings => ({ ...DEFAULTS, ...(readStored(MACHINE_NOISE_KEY, OWNER) as Partial<MachineNoiseSettings> | null) });

export const useMachineNoiseStore = create<SettingsState<MachineNoiseSettings>>((set, get) => ({
  settings: read(),
  change: (changes) => {
    const settings = { ...get().settings, ...changes };
    writeStored(MACHINE_NOISE_KEY, settings, OWNER);
    set({ settings });
  },
}));

// Changé dans un autre onglet.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', ({ key }) => key === MACHINE_NOISE_KEY && useMachineNoiseStore.setState({ settings: read() }));
}

/** Amplification pour un réglage : 1 au milieu, un peu moins de 3 au maximum. */
export const gainOf = ({ isOn, level }: MachineNoiseSettings): number => (isOn ? (level * 2) ** 1.5 : 0);
