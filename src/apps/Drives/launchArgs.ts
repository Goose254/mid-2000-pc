import type { DriveLetter } from '@/common/fs';

/** Lecteur visé par une boîte ; absent, tous sont proposés. */
export interface DriveLaunchArgs {
  drive?: DriveLetter;
  /** Une fois la disquette insérée, son dossier s'ouvre. */
  opens?: boolean;
}

export interface BurnLaunchArgs {
  /** Efface le CD-RW au lieu de graver. */
  erase?: boolean;
}
