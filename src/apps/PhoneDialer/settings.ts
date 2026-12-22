import { createSettingsStore } from '@/common/stores/settingsStore';

export type CallKind = 'phone' | 'internet';

/** Numéro composé ou retenu. */
export interface Entry {
  name: string;
  address: string;
  kind: CallKind;
}

export interface SpeedDialEntry extends Entry {
  id: string;
}

export const useDialerStore = createSettingsStore<{
  speedDial: SpeedDialEntry[];
  redial: Entry[];
  /** Contacts de « Mon annuaire réseau », par identifiant. */
  users: string[];
  servers: string[];
  defaultKind: CallKind;
  cancelsEcho: boolean;
  showsToolbar: boolean;
  showsLabels: boolean;
  showsStatusBar: boolean;
  hidesMinimized: boolean;
  callOnTop: boolean;
  callCloses: boolean;
  callSide: 'left' | 'right';
  callKeys: boolean;
  /** Avertit avant de quitter. */
  confirmsExit: boolean;
}>('mid-2000-pc-dialer-v1', {
  speedDial: [],
  redial: [],
  users: ['kevin', 'josette', 'sophie'],
  servers: [],
  defaultKind: 'phone',
  cancelsEcho: true,
  showsToolbar: true,
  showsLabels: true,
  showsStatusBar: true,
  hidesMinimized: false,
  callOnTop: true,
  callCloses: false,
  callSide: 'right',
  callKeys: true,
  confirmsExit: true,
});

export const saveSpeedDial = (entry: Entry & { id?: string }): void => {
  const { settings, change } = useDialerStore.getState();
  const { id } = entry;
  change({
    speedDial: id
      ? settings.speedDial.map((other) => (other.id === id ? { ...entry, id } : other))
      : [...settings.speedDial, { ...entry, id: crypto.randomUUID() }],
  });
};
