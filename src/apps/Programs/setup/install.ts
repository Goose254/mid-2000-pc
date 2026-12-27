/** Installation et désinstallation d'un programme, sans rien de visible. */
import i18n from 'i18next';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { childPath, extensionOf, FsError, getParentPath, isInUse, normalizePath, useFsStore } from '@/common/fs';
import { forgetProgram, InstalledProgram, registerProgram, useInstalledProgramsStore } from '@/common/stores/installedProgramsStore';
import { systemNow } from '@/common/utils/systemClock';
import { bytesOf, programContent } from '../exe/binary';
import { programData } from '../exe/data';
import { ProgramBytes, ProgramFile, uninstallerOf, withoutSetup } from '../exe/format';
import { START_MENU_PROGRAMS } from './folders';

export interface InstallOptions {
  folder: string;
  hasDesktopIcon: boolean;
  hasStartMenu: boolean;
}

export interface InstallStep {
  path: string;
  run: () => void;
}

export interface Installation {
  /** Un fichier après l'autre, pour montrer l'avancement. */
  steps: InstallStep[];
  /** Tout est copié : le programme est inscrit. */
  finish: () => InstalledProgram;
  /** Annulation : retire ce qui vient d'être créé. */
  rollBack: () => void;
}

const UNINSTALLER = 'unins000.exe';

const language = (): 'fr' | 'en' => (i18n.language.startsWith('en') ? 'en' : 'fr');
const windowsLines = (text: string): string => `${text.replace(/\r?\n/g, '\r\n')}\r\n`;

/** Dossiers à créer pour arriver à celui-ci, du plus profond au plus proche de la racine. */
const missingFolders = (path: string): string[] => {
  const fs = useFsStore.getState();
  const missing: string[] = [];
  for (let folder: string | null = normalizePath(path); folder && !fs.exists(folder); folder = getParentPath(folder)) missing.push(folder);
  return missing;
};

interface PlannedFile {
  path: string;
  content: string;
  dataUrl?: string;
}

/** Ce qu'une installation pose sur le disque, le programme en tête. */
export const plannedFiles = (bytes: ProgramBytes, { about, native, setup }: ProgramFile, { folder, hasDesktopIcon, hasStartMenu }: InstallOptions): { files: PlannedFile[]; exe: string; uninstaller: string; menuFolder: string } => {
  if (!setup) throw new Error(`Sans installation : ${about.name}`);
  const target = normalizePath(folder);
  const t = i18n.getFixedT(null, 'Programs');
  const exe = childPath(target, about.exe);
  const uninstaller = childPath(target, UNINSTALLER);
  const readme = childPath(target, t('setup.files.readme'));
  const menuFolder = childPath(START_MENU_PROGRAMS, about.name);
  const program = programContent(withoutSetup(bytes), native?.size);
  const remover = programContent(uninstallerOf(bytes));

  const files: PlannedFile[] = [
    { path: exe, ...program },
    ...(setup.data ?? []).map(({ name, size }) => ({ path: childPath(target, name), content: programData(name, size) })),
    { path: childPath(target, t('setup.files.licence')), content: windowsLines(setup.licence[language()]) },
    { path: readme, content: windowsLines(setup.readme[language()]) },
    { path: uninstaller, ...remover },
    ...(hasDesktopIcon ? [{ path: childPath(SPECIAL_PATHS.desktop, `${about.name}.lnk`), content: exe }] : []),
    ...(hasStartMenu
      ? [
          { path: childPath(menuFolder, `${about.name}.lnk`), content: exe },
          { path: childPath(menuFolder, `${t('setup.shortcuts.readme')}.lnk`), content: readme },
          { path: childPath(menuFolder, `${t('setup.shortcuts.uninstall', { name: about.name })}.lnk`), content: uninstaller },
        ]
      : []),
  ];
  return { files, exe, uninstaller, menuFolder };
};

/** Prépare l'installation de `path`, un programme d'installation. */
export const prepareInstallation = (path: string, file: ProgramFile, options: InstallOptions): Installation => {
  const fs = useFsStore.getState();
  const node = fs.node(path);
  const { about, setup } = file;
  if (node?.type !== 'file' || !setup) throw new FsError('ENOENT', `Programme d'installation introuvable : ${path}`, path);
  const target = normalizePath(options.folder);
  const { hasStartMenu } = options;
  const { files, exe, uninstaller, menuFolder } = plannedFiles(bytesOf(node), file, options);

  const createdFolders = [...new Set([...missingFolders(target), ...(hasStartMenu ? missingFolders(menuFolder) : [])])];
  const createdFiles: string[] = [];

  return {
    steps: files.map(({ path: destination, content, dataUrl }) => ({
      path: destination,
      run: () => {
        const store = useFsStore.getState();
        store.mkdir(getParentPath(destination) ?? target, { recursive: true });
        if (!store.exists(destination)) createdFiles.push(destination);
        store.writeFile(destination, content, dataUrl);
      },
    })),
    finish: () => {
      const store = useFsStore.getState();
      // Réinstallé ailleurs ou par-dessus : ce qui était déjà inscrit ici le reste.
      const before = useInstalledProgramsStore.getState().settings.programs.find(({ id }) => id === about.id);
      const isSamePlace = before?.folder.toLowerCase() === target.toLowerCase();
      const installed: InstalledProgram = {
        id: about.id,
        name: about.name,
        version: about.version,
        publisher: about.publisher,
        folder: target,
        exe,
        uninstaller,
        files: [...new Set([...files.map((entry) => entry.path), ...(isSamePlace ? before.files : [])])],
        folders: [...new Set([...createdFolders, ...(isSamePlace ? before.folders : [])])],
        size: files.reduce((total, entry) => total + (store.stat(entry.path)?.size ?? 0), 0),
        installedAt: systemNow(),
        ...(about.opens && { opens: about.opens }),
      };
      registerProgram(installed);
      return installed;
    },
    rollBack: () => {
      createdFiles.reverse().forEach(discard);
      createdFolders.forEach(discardIfEmpty);
    },
  };
};

/** Supprime sans passer par la Corbeille ; `false` si rien n'a pu l'être. */
const discard = (path: string): boolean => {
  const fs = useFsStore.getState();
  if (!fs.exists(path)) return true;
  try {
    fs.deletePermanently(path);
    return true;
  } catch {
    return false;
  }
};

const discardIfEmpty = (path: string): boolean => {
  const fs = useFsStore.getState();
  if (!fs.exists(path)) return true;
  return fs.stat(path)?.type === 'folder' && fs.readDir(path).length === 0 && discard(path);
};

/** Fichier de réglages que le programme a pu écrire à côté de lui. */
const settingsFile = (exe: string): string => `${exe.slice(0, -extensionOf(exe).length)}ini`;

/** Programme inscrit que ce désinstalleur retire : celui de son dossier, à défaut du même nom. */
export const findInstalled = (file: ProgramFile, path: string): InstalledProgram | undefined => {
  const { programs } = useInstalledProgramsStore.getState().settings;
  return programs.find(({ uninstaller }) => uninstaller.toLowerCase() === path.toLowerCase()) ?? programs.find(({ id }) => id === file.about.id);
};

/** Le programme tourne-t-il encore ? */
export const isRunning = ({ exe }: InstalledProgram): boolean => {
  const node = useFsStore.getState().node(exe);
  return node !== null && isInUse(node);
};

/**
 * Retire ce que l'installation a posé, et rien d'autre : les documents de
 * l'utilisateur restent, avec leur dossier. `false` s'il reste quelque chose.
 */
export const uninstall = (program: InstalledProgram): boolean => {
  const files = [settingsFile(program.exe), ...program.files].map(discard);
  const folders = program.folders.map(discardIfEmpty);
  forgetProgram(program.id);
  return [...files, ...folders].every(Boolean);
};

/** Dossier proposé : celui où le programme est déjà, sinon Program Files. */
export const proposedFolder = (file: ProgramFile, programFiles: string): string =>
  useInstalledProgramsStore.getState().settings.programs.find(({ id }) => id === file.about.id)?.folder ?? childPath(programFiles, file.setup?.folder ?? file.about.name);

