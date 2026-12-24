import { createSettingsStore } from './settingsStore';

/** Ce que l'installation d'un programme a inscrit, comme dans le Registre. */
export interface InstalledProgram {
  id: string;
  name: string;
  version: string;
  publisher: string;
  folder: string;
  /** Chemins complets. */
  exe: string;
  uninstaller: string;
  /** Tout ce qui a été posé sur le disque, raccourcis compris. */
  files: string[];
  /** Dossiers créés, du plus profond au plus proche de la racine. */
  folders: string[];
  /** Octets. */
  size: number;
  installedAt: number;
  /** Documents qu'il ouvre. */
  opens?: { extension: string; label: { fr: string; en: string } };
}

export const useInstalledProgramsStore = createSettingsStore<{ programs: InstalledProgram[] }>('mid-2000-pc-programs-v1', { programs: [] });

export const registerProgram = (program: InstalledProgram): void => {
  const { settings, change } = useInstalledProgramsStore.getState();
  change({ programs: [...settings.programs.filter(({ id }) => id !== program.id), program] });
};

export const forgetProgram = (id: string): void => {
  const { settings, change } = useInstalledProgramsStore.getState();
  change({ programs: settings.programs.filter((program) => program.id !== id) });
};

/** Programme installé qui ouvre les fichiers de cette extension. */
export const programForExtension = (extension: string): InstalledProgram | undefined =>
  useInstalledProgramsStore.getState().settings.programs.find(({ opens }) => opens?.extension === extension);
