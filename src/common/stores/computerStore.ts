import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-computer-v1';

interface ComputerIdentity {
  /** Nom NetBIOS : 15 caractères au plus, en capitales. */
  name: string;
  description: string;
  workgroup: string;
  /** Suffixe DNS, vide sur un ordinateur de maison. */
  dnsSuffix: string;
}

interface ComputerState extends ComputerIdentity {
  change: (changes: Partial<ComputerIdentity>) => void;
}

/** Nom de l'ordinateur, choisi dans « Propriétés système ». */
export const useComputerStore = create<ComputerState>((set, get) => ({
  name: 'PC-2005',
  description: '',
  workgroup: 'MSHOME',
  dnsSuffix: '',
  ...(readStored(STORAGE_KEY) as Partial<ComputerIdentity> | null),
  change: (changes) => {
    set(changes);
    const { name, description, workgroup, dnsSuffix } = get();
    writeStored(STORAGE_KEY, { name, description, workgroup, dnsSuffix });
  },
}));
