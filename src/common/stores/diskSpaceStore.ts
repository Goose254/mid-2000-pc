import { create } from 'zustand';

interface DiskSpaceState {
  /** Le navigateur a refusé le dernier enregistrement du disque : le travail récent n'est qu'en mémoire. */
  isFull: boolean;
}

/** Place laissée par le navigateur au disque virtuel. */
export const useDiskSpaceStore = create<DiskSpaceState>(() => ({ isFull: false }));
