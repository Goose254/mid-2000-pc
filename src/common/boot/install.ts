/** Installation de Windows : ce qu'elle laisse sur le disque dur, et dans les réglages. */
import { BOOT_INI, cloneNode, createFileNode, createInitialFs, findChild, flushFs, FsFileNode, FsFolderNode, resolveNode, restoreSystemFiles, splitPath, useFsStore } from '../fs';
import { generateNodeId } from '../fs/tree';
import { machineStorage } from '../network/machine';
import { readStored, writeStored } from '../utils/storage';
import { systemNow } from '../utils/systemClock';
import { tried } from '../tips/triedStore';
import { parseBootIni } from './bootTarget';

/** Tout le disque dur, en octets. */
export const HARD_DISK_BYTES = 40 * 1024 ** 3;

/** `repair` garde les programmes et les réglages, `fresh` repart de zéro. */
export type SetupMode = 'fresh' | 'repair';

/** Réponses de la partie en mode texte, relues au redémarrage par la partie graphique. */
const ANSWER_FILE = '$winnt$.inf';

const system32 = (root: FsFolderNode): FsFolderNode | null => {
  const windows = findChild(root, 'WINDOWS');
  const folder = windows?.type === 'folder' ? findChild(windows, 'system32') : undefined;
  return folder?.type === 'folder' ? folder : null;
};

/** Installation commencée, qui se poursuit au redémarrage ; `null` s'il n'y en a pas. */
export const pendingSetup = (root: FsFolderNode): SetupMode | null => {
  const folder = system32(root);
  const file = folder && findChild(folder, ANSWER_FILE);
  if (file?.type !== 'file') return null;
  return file.content.includes('mode=repair') ? 'repair' : 'fresh';
};

const withAnswers = (root: FsFolderNode, mode: SetupMode, now: number): FsFolderNode => {
  const folder = system32(root)!;
  folder.children = folder.children.filter(({ name }) => name !== ANSWER_FILE);
  folder.children.push(createFileNode(ANSWER_FILE, `[data]\r\nmode=${mode}\r\n`, now));
  return root;
};

/** Partition vide : `none` tant qu'elle n'est pas formatée. */
export const blankPartition = (fileSystem: FsFolderNode['fileSystem'], capacity?: number): FsFolderNode => {
  const now = systemNow();
  return { id: `c-${now}`, name: 'C:', type: 'folder', createdAt: now, modifiedAt: now, children: [], ...(fileSystem && { fileSystem }), ...(capacity && { capacity }) };
};

/**
 * Disque dur une fois les fichiers copiés. Sans formatage, les documents
 * restent ; seul le dossier `WINDOWS` est remplacé.
 */
export const installedRoot = (before: FsFolderNode, now = systemNow()): FsFolderNode => {
  const { root } = createInitialFs();
  const isEmpty = before.children.length === 0;
  const kept = cloneNode(before);
  kept.children = isEmpty ? root.children : [...kept.children.filter(({ name }) => !['windows', 'boot.ini'].includes(name.toLowerCase())), findChild(root, 'WINDOWS')!];
  restoreSystemFiles(kept, now);
  return withAnswers(kept, 'fresh', now);
};

/** Remet les fichiers de Windows absents, et un `boot.ini` qui se lit. */
export const repairedRoot = (before: FsFolderNode, now = systemNow()): FsFolderNode => {
  const root = cloneNode(before);
  const bootIni = findChild(root, 'boot.ini');
  if (bootIni?.type === 'file' && !parseBootIni(bootIni.content).isValid) {
    bootIni.content = BOOT_INI;
    bootIni.size = BOOT_INI.length;
  }
  restoreSystemFiles(root, now);
  return withAnswers(root, 'repair', now);
};

/** Un dossier `\WINDOWS` que l'on pourrait réparer ou écraser. */
export const hasWindows = (root: FsFolderNode): boolean => root.fileSystem !== 'none' && system32(root) !== null;

/** Ce qui n'est pas dans Windows : la machine d'abord, puis ce qui est en ligne (page perso, licences, astuces essayées). */
const KEPT_KEYS = /^mid-2000-pc-(cmos|clock-offset|fs|home-page|josette|kevin|kevin-site|kevin-countdown|licences|tried)-v1$/;
export const isWindowsKey = (key: string): boolean => /^(mid-2000-pc|desktop|minesweeper)-/.test(key) && !KEPT_KEYS.test(key);

const OOBE_KEY = 'mid-2000-pc-oobe-v1';

/** Un Windows tout neuf : comptes, réglages et parties enregistrées disparaissent. */
const forgetSettings = (): void => {
  Object.keys(machineStorage.entries()).filter(isWindowsKey).forEach((key) => machineStorage.removeItem(key));
};

/**
 * Fin de la partie en mode texte. Les programmes gardent leurs réglages en
 * mémoire : la page se recharge, ce qui redémarre l'ordinateur.
 */
export const finishTextSetup = async (mode: SetupMode): Promise<void> => {
  const { root, replaceRoot } = useFsStore.getState();
  replaceRoot(mode === 'fresh' ? installedRoot(root) : repairedRoot(root), mode === 'repair');
  await flushFs();
  if (mode === 'fresh') forgetSettings();
  window.location.reload();
};

/** Fin de la partie graphique : Windows démarrera normalement, après l'accueil s'il est neuf. */
export const finishSetup = (mode: SetupMode): void => {
  const { root, replaceRoot } = useFsStore.getState();
  const next = cloneNode(root);
  const folder = system32(next);
  if (folder) folder.children = folder.children.filter(({ name }) => name !== ANSWER_FILE);
  replaceRoot(next, true);
  if (mode === 'fresh') machineStorage.setItem(OOBE_KEY, '1');
  tried(mode === 'fresh' ? 'reinstaller-windows' : 'reparer-windows-avec-le-cd');
};

/** Premier démarrage d'un Windows neuf : on lui dit qui va l'utiliser. */
export const isFirstRun = (): boolean => machineStorage.getItem(OOBE_KEY) !== null;
export const endFirstRun = (): void => machineStorage.removeItem(OOBE_KEY);

/** Dépose un fichier dans un dossier de `C:`, à la place de celui du même nom. */
export const installFile = (folder: string, file: FsFileNode): void => {
  const { root, replaceRoot } = useFsStore.getState();
  const next = cloneNode(root);
  const parent = resolveNode(next, splitPath(folder).segments);
  if (parent?.type !== 'folder') return;
  const now = systemNow();
  parent.children = parent.children.filter(({ name }) => name.toLowerCase() !== file.name.toLowerCase());
  parent.children.push({ ...file, id: generateNodeId(), createdAt: now, modifiedAt: now, hidden: undefined, readOnly: undefined, pending: undefined });
  replaceRoot(next, true);
};

/** Compte Administrateur, créé par l'installation ; il n'apparaît pas à l'accueil. */
const ADMINISTRATOR_KEY = 'mid-2000-pc-administrator-v1';

export const administratorPassword = (): string => {
  const stored = readStored(ADMINISTRATOR_KEY);
  return typeof stored === 'string' ? stored : '';
};
export const setAdministratorPassword = (password: string): void => writeStored(ADMINISTRATOR_KEY, password);
