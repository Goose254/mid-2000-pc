import { FsError, getBaseName, getParentPath, useFsStore } from '@/common/fs';
import { isInstalled } from '@/common/stores/componentsStore';
import { APP_REGISTRY, findAppByCommand, getAppName } from '@/apps/registry';
import ProgramIcon from '@/assets/icons/program.svg';

export interface Program {
  id: string;
  name: string;
  icon: string;
  path: string;
  version: string;
}

/** Programmes livrés avec leur propre numéro de version. */
const VERSIONS: Record<string, string> = {
  'iexplore.exe': '6.00.2900.5512',
  'msimn.exe': '6.00.2900.5512',
  'wab.exe': '6.00.2900.5512',
  'wmplayer.exe': '9.00.00.4503',
  'msmsgs.exe': '4.7.3001',
  'moviemk.exe': '2.1.4028.0',
};
/** Programmes du menu Démarrer qui ne sont dans aucun de ses dossiers. */
const OTHERS = ['iexplore.exe', 'msimn.exe', 'wmplayer.exe', 'msmsgs.exe', 'moviemk.exe'];
const ROOTS = ['C:\\WINDOWS', 'C:\\WINDOWS\\system32', 'C:\\Program Files'];

/** Chemins des programmes du disque, par nom. */
const findPrograms = (): Map<string, string> => {
  const found = new Map<string, string>();
  const fs = useFsStore.getState();
  const scan = (folder: string, depth: number) => {
    try {
      fs.readDir(folder).forEach(({ name, path, type }) => {
        if (type === 'folder' && depth > 0) scan(path, depth - 1);
        else if (type === 'file' && !found.has(name.toLowerCase())) found.set(name.toLowerCase(), path);
      });
    } catch (error) {
      if (!(error instanceof FsError)) throw error;
    }
  };
  ROOTS.forEach((root) => scan(root, root === 'C:\\Program Files' ? 2 : 0));
  return found;
};

/** Programmes proposés par l'assistant : ceux du menu Démarrer. */
export const listPrograms = (): Program[] => {
  const paths = findPrograms();
  return APP_REGISTRY.filter(
    ({ id, programFolder }) => id.endsWith('.exe') && id !== 'mstask.exe' && isInstalled(id) && (programFolder !== undefined || OTHERS.includes(id))
  )
    .map((app) => ({
      id: app.id,
      name: getAppName(app),
      icon: app.icons.xsmall,
      path: paths.get(app.executables[0]) ?? `C:\\WINDOWS\\system32\\${app.executables[0]}`,
      version: VERSIONS[app.id] ?? '5.1.2600.5512',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

/** Ligne de commande d'un chemin, entre guillemets s'il a des espaces. */
export const quotePath = (path: string): string => (path.includes(' ') ? `"${path}"` : path);

/** Chemin du programme d'une ligne de commande, sans ses paramètres. */
export const programPath = (command: string): string => command.trim().match(/^"([^"]*)/)?.[1] ?? command.trim().split(' ')[0];

export const folderOf = (path: string): string => getParentPath(path) ?? '';

/** Nom sans dossier ni extension, proposé pour la tâche. */
export const nameOf = (path: string): string => getBaseName(path).replace(/\.[^.]+$/, '');

export const taskIcon = (command: string): { large: string; medium: string; xsmall: string } =>
  findAppByCommand(command)?.icons ?? { large: ProgramIcon, medium: ProgramIcon, xsmall: ProgramIcon };
