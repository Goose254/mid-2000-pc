import { create } from 'zustand';
import { currentMachine, MACHINES } from '../network/machine';
import { readStored, writeStored } from '../utils/storage';

const STORAGE_KEY = 'mid-2000-pc-computer-v1';

interface ComputerIdentity {
  /** Nom NetBIOS : 15 caractères au plus, en capitales. */
  name: string;
  description: string;
  workgroup: string;
  /** Suffixe DNS, vide sur un ordinateur de maison. */
  dnsSuffix: string;
  /** À qui Windows est concédé ; vide, c'est le compte qui a ouvert la session. */
  owner: string;
  organization: string;
}

interface ComputerState extends ComputerIdentity {
  change: (changes: Partial<ComputerIdentity>) => void;
}

/** Nom de l'ordinateur, choisi dans « Propriétés système ». */
export const useComputerStore = create<ComputerState>((set, get) => ({
  name: MACHINES[currentMachine()].name,
  description: '',
  workgroup: 'MSHOME',
  dnsSuffix: '',
  owner: '',
  organization: '',
  ...(readStored(STORAGE_KEY) as Partial<ComputerIdentity> | null),
  change: (changes) => {
    set(changes);
    const { name, description, workgroup, dnsSuffix, owner, organization } = get();
    writeStored(STORAGE_KEY, { name, description, workgroup, dnsSuffix, owner, organization });
  },
}));
