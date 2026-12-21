/** Ouverture d'un fichier ou d'un dossier avec l'application qui sait le lire. */
import { fileKind, getBaseName, normalizePath, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import type { ExplorerLaunchArgs } from './Explorer/locations';
import type { NotepadLaunchArgs } from './Notepad/main';
import { findAppByExecutable } from './registry';

/**
 * Résultat d'une ouverture : `noProgram` si aucune application ne lit ce type
 * de fichier, `missing` si le chemin n'existe pas.
 */
export type OpenResult = 'opened' | 'noProgram' | 'missing';

export const openPath = (path: string): OpenResult => {
  const fs = useFsStore.getState();
  if (!fs.exists(path)) return 'missing';

  const { launchApp } = useAppsStore.getState();
  const target = normalizePath(path);
  if (fs.stat(target)?.type === 'folder') {
    launchApp('explorer.exe', { location: { kind: 'folder', path: target } } satisfies ExplorerLaunchArgs);
    return 'opened';
  }

  const name = getBaseName(target);
  switch (fileKind(name)) {
    case 'text':
      launchApp('notepad.exe', { path: target } satisfies NotepadLaunchArgs);
      return 'opened';
    case 'program': {
      const app = findAppByExecutable(name);
      if (!app) return 'noProgram';
      launchApp(app.id);
      return 'opened';
    }
    default:
      return 'noProgram';
  }
};
