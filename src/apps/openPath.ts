/** Ouverture d'un fichier, d'un dossier ou d'une adresse Web avec ce qui sait le lire. */
import { extensionOf, fileKind, getBaseName, normalizePath, useFsStore } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import type { ExplorerLaunchArgs } from './Explorer/locations';
import type { NotepadLaunchArgs } from './Notepad/main';
import { isInstalled } from '@/common/stores/componentsStore';
import { runControl } from './controlCommand';
import { findAppByExecutable } from './registry';

/**
 * Résultat d'une ouverture : `noProgram` si aucune application ne lit ce type
 * de fichier, `missing` si le chemin (ou la cible du raccourci) n'existe pas.
 */
export type OpenResult = 'opened' | 'noProgram' | 'missing';

const isWebAddress = (text: string): boolean => /^(https?:\/\/|www\.)\S+$/i.test(text);

export const openPath = (path: string): OpenResult => {
  if (isWebAddress(path)) {
    window.open(/^www\./i.test(path) ? `https://${path}` : path, '_blank', 'noopener,noreferrer');
    return 'opened';
  }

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
      if (name.toLowerCase() === 'control.exe') {
        runControl();
        return 'opened';
      }
      const app = findAppByExecutable(name);
      if (!app || !isInstalled(app.id)) return 'noProgram';
      launchApp(app.id);
      return 'opened';
    }
    case 'shortcut': {
      const destination = fs.readFile(target);
      // Un raccourci ne vise jamais un autre raccourci (voir `createShortcuts`).
      return extensionOf(destination) === 'lnk' ? 'missing' : openPath(destination);
    }
    default:
      return 'noProgram';
  }
};
