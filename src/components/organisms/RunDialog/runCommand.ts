import { WEB_SITES } from '@/common/constants/webSites';
import { extensionOf, FsError, normalizePath, useFsStore } from '@/common/fs';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openPath, OpenResult } from '@/apps/openPath';
import { isFolderApplet, runControl } from '@/apps/controlCommand';
import { net, shutdown } from '@/apps/CommandPrompt/networkTools';
import { splitArguments } from '@/apps/CommandPrompt/shellPaths';
import { findAppByCommand, parseExecutableName } from '@/apps/registry';
import { isInstalled } from '@/common/stores/componentsStore';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';
import type { ExplorerLaunchArgs } from '@/apps/Explorer/locations';
import { useAppsStore } from '@/common/stores/appsStore';

/** Variables d'environnement reconnues dans une commande. */
const VARIABLES: Record<string, string> = {
  windir: 'C:\\WINDOWS',
  systemroot: 'C:\\WINDOWS',
  systemdrive: 'C:',
  programfiles: 'C:\\Program Files',
  userprofile: 'C:\\Documents and Settings\\Utilisateur',
  homepath: 'C:\\Documents and Settings\\Utilisateur',
  temp: 'C:\\WINDOWS\\Temp',
  tmp: 'C:\\WINDOWS\\Temp',
};

/** Dossiers de l'adresse `shell:`. */
const SHELL_FOLDERS: Record<string, string> = {
  personal: SPECIAL_PATHS.myDocuments,
  'my pictures': SPECIAL_PATHS.myPictures,
  'my music': SPECIAL_PATHS.myMusic,
  desktop: SPECIAL_PATHS.desktop,
  favorites: SPECIAL_PATHS.favoris,
  startup: SPECIAL_PATHS.startup,
  fonts: 'C:\\WINDOWS\\Fonts',
};

export const expandVariables = (text: string): string =>
  text.replace(/%([^%]+)%/g, (whole, name: string) => VARIABLES[name.toLowerCase()] ?? whole);

/** Sépare le programme de ses arguments : `"C:\Mes documents\a.exe" b` → [`C:\Mes documents\a.exe`, `b`]. */
export const splitCommand = (command: string): { program: string; args: string } => {
  const [, quoted, bare, args = ''] = command.trim().match(/^(?:"([^"]*)"?|(\S+))\s*([\s\S]*)$/) ?? [];
  return { program: quoted ?? bare ?? '', args: args.trim().replace(/^"([^"]*)"$/, '$1') };
};

/** Chemin existant, essayé tel quel puis dans le dossier de l'utilisateur. */
const existingPath = (text: string): string | null => {
  const fs = useFsStore.getState();
  try {
    if (/^[a-z]:|^\\/i.test(text)) return fs.exists(text) ? normalizePath(text) : null;
  } catch (error) {
    if (error instanceof FsError) return null;
    throw error;
  }
  const inDocuments = `${SPECIAL_PATHS.myDocuments}\\${text}`;
  return text !== '' && fs.exists(inDocuments) ? normalizePath(inDocuments) : null;
};

/**
 * Exécute une ligne de commande : programme du registre (avec un document en
 * argument), dossier, document ou adresse Web.
 */
export const runCommand = (input: string): OpenResult => {
  const command = expandVariables(input.trim());
  const { program, args } = splitCommand(command);

  // « shell:startup » : un dossier de l'utilisateur, par son nom interne.
  const shellFolder = SHELL_FOLDERS[command.toLowerCase().replace(/^shell:/, '')];
  if (/^shell:/i.test(command)) return shellFolder ? openPath(shellFolder) : 'missing';

  // Un chemin sans guillemets peut contenir des espaces.
  if (/^\\\\[^\\]+\\?$/.test(command)) return openPath(command);
  const wholePath = existingPath(command.replace(/^"|"$/g, ''));
  if (wholePath) return openPath(wholePath);
  if (/^(https?:\/\/|www\.)/i.test(program)) return openPath(program);

  const executable = parseExecutableName(command) ?? '';
  if (['control', 'control.exe'].includes(executable) || isFolderApplet(executable)) {
    runControl(isFolderApplet(executable) ? executable : args);
    return 'opened';
  }

  // Leur console s'ouvre et se referme aussitôt : on n'en voit que l'effet.
  const tool = { net, shutdown }[executable.replace(/\.exe$/, '')];
  if (tool) {
    const rest = command.replace(/^("[^"]*"|\S+)\s*/, '');
    tool(splitArguments(rest), rest);
    return 'opened';
  }

  if (['wupdmgr', 'wupdmgr.exe'].includes(executable)) return openPath(WEB_SITES.windowsUpdate);

  const app = findAppByCommand(command);
  if (!app || !isInstalled(app.id)) return 'missing';

  const { launchApp } = useAppsStore.getState();
  const path = args === '' ? null : existingPath(args);
  if (path && app.opens) {
    void launchApp(app.id, { path } satisfies DocumentLaunchArgs);
  } else if (path && app.id === 'explorer.exe') {
    // « explorer fichier.txt » ouvre le fichier, comme un double-clic.
    if (extensionOf(path) !== '') return openPath(path);
    void launchApp(app.id, { location: { kind: 'folder', path } } satisfies ExplorerLaunchArgs);
  } else if (args !== '' && !args.startsWith('/') && (app.opens || app.id === 'explorer.exe')) {
    return 'missing';
  } else {
    void launchApp(app.id);
  }
  return 'opened';
};
