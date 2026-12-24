/** Ouverture d'un fichier, d'un dossier ou d'une adresse Web avec ce qui sait le lire. */
import { packageOfSetup } from '@/common/drivers/packages';
import { DriveLetter, extensionOf, fileKind, getBaseName, normalizePath, useFsStore } from '@/common/fs';
import { findHost, sharesFiles } from '@/common/network/hosts';
import { useAppsStore } from '@/common/stores/appsStore';
import type { DriveLaunchArgs } from './Drives/launchArgs';
import type { DriverSetupLaunchArgs } from './DriverSetup/launchArgs';
import type { ExplorerLaunchArgs } from './Explorer/locations';
import type { InternetExplorerLaunchArgs } from './InternetExplorer/main';
import { useRecentDocumentsStore } from '@/common/stores/recentDocumentsStore';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import { isInstalled } from '@/common/stores/componentsStore';
import { runControl } from './controlCommand';
import { findAppByExecutable, getAppsForFile } from './registry';

/**
 * Résultat d'une ouverture : `noProgram` si aucune application ne lit ce type
 * de fichier, `missing` si le chemin (ou la cible du raccourci) n'existe pas.
 */
export type OpenResult = 'opened' | 'noProgram' | 'missing';

const isWebAddress = (text: string): boolean => /^(https?:\/\/|www\.)\S+$/i.test(text);

export const openPath = (path: string): OpenResult => {
  if (isWebAddress(path)) {
    if (!isInstalled('iexplore.exe')) return 'noProgram';
    const url = /^www\./i.test(path) ? `http://${path}` : path;
    useAppsStore.getState().launchApp('iexplore.exe', { url } satisfies InternetExplorerLaunchArgs);
    return 'opened';
  }

  const fs = useFsStore.getState();
  const { launchApp } = useAppsStore.getState();
  // « \\SALON » : l'ordinateur et ce qu'il partage.
  const host = /^\\\\[^\\]+\\?$/.test(path) ? findHost(path.replace(/\\$/, '')) : null;
  if (host) {
    if (!sharesFiles(host)) return 'missing';
    launchApp('explorer.exe', { location: { kind: 'host', name: host.name } } satisfies ExplorerLaunchArgs);
    return 'opened';
  }
  if (!fs.exists(path)) {
    // Lecteur vide : quel disque y mettre ?
    if (!/^[ade]:\\?$/i.test(path)) return 'missing';
    launchApp('insertdisk.exe', { drive: `${path[0].toUpperCase()}:` as DriveLetter, opens: true } satisfies DriveLaunchArgs);
    return 'opened';
  }

  const target = normalizePath(path);
  if (fs.stat(target)?.type === 'folder') {
    launchApp('explorer.exe', { location: { kind: 'folder', path: target } } satisfies ExplorerLaunchArgs);
    return 'opened';
  }

  const name = getBaseName(target);
  switch (fileKind(name)) {
    case 'program': {
      if (name.toLowerCase() === 'control.exe') {
        runControl();
        return 'opened';
      }
      const setup = fs.readFile(target);
      if (packageOfSetup(setup)) {
        launchApp('drvsetup.exe', { setup } satisfies DriverSetupLaunchArgs);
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
    default: {
      const app = getAppsForFile(name).find(({ id }) => isInstalled(id));
      if (!app) return 'noProgram';
      useRecentDocumentsStore.getState().add(target);
      launchApp(app.id, { path: target } satisfies DocumentLaunchArgs);
      return 'opened';
    }
  }
};
