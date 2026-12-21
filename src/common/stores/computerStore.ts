import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-computer-v1';

interface ComputerIdentity {
  /** Nom NetBIOS : 15 caractères au plus, en capitales. */
  name: string;
  description: string;
}

interface ComputerState extends ComputerIdentity {
  change: (identity: ComputerIdentity) => void;
}

/** Nom de l'ordinateur, choisi dans « Propriétés système ». */
export const useComputerStore = create<ComputerState>((set) => ({
  name: 'PC-2005',
  description: '',
  ...(readStored(STORAGE_KEY) as Partial<ComputerIdentity> | null),
  change: (identity) => {
    writeStored(STORAGE_KEY, identity);
    set(identity);
  },
}));
