import { createSettingsStore } from '@/common/stores/settingsStore';
import { DEFAULT_RDP, RdpSettings } from './rdp';

const MAX_RECENTS = 10;

interface Stored {
  /** Dernière connexion, reprise à l'ouverture. */
  last: RdpSettings;
  recents: string[];
  /** « Ne plus me proposer » : ordinateurs à qui l'on confie disques et ports. */
  trusted: string[];
  hasOptions: boolean;
}

export const useRemoteStore = createSettingsStore<Stored>('mid-2000-pc-remote-desktop-v1', {
  last: DEFAULT_RDP,
  recents: [],
  trusted: [],
  hasOptions: false,
});

/** Le plus récent d'abord, chacun une fois. */
export const withRecent = (recents: readonly string[], address: string): string[] =>
  [address, ...recents.filter((recent) => recent.toLowerCase() !== address.toLowerCase())].slice(0, MAX_RECENTS);
