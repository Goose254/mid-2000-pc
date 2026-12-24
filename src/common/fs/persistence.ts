/**
 * Persistance du système de fichiers.
 *
 * Le disque vit dans IndexedDB (`diskStorage.ts`), que `openDisk` ouvre avant
 * le démarrage de l'application. Sans elle, il se rabat sur le localStorage, où
 * les premières versions du site le gardaient ; un disque trouvé là-bas est
 * repris, puis effacé une fois recopié.
 */
import { COMPOSITIONS } from '../sound/score';
import { currentMachine, MachineId, machineStorage } from '../network/machine';
import { useDiskSpaceStore } from '../stores/diskSpaceStore';
import { DiskStorage, openDiskStorage } from './diskStorage';
import { createInitialRoot } from './initialTree';
import { addSampleFavorites, addSampleMusic, addSamplePictures, removeFormerSamples, restoreSystemFiles, shareDocuments } from './systemFiles';
import { createMedia, DRIVE_OF, refreshSystemDisc } from './media';
import { FsFolderNode, FsMedium, FsNode, PersistedFs, TrashItem } from './types';

/** Un disque chargé a toujours sa boîte de disques. */
type LoadedFs = PersistedFs & { media: FsMedium[] };

/** Clé de stockage versionnée (convention kebab-case du projet). */
export const FS_STORAGE_KEY = 'mid-2000-pc-fs-v1';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Garde de type d'un nœud (validation défensive au chargement). */
const isFsNode = (value: unknown): value is FsNode => {
  if (!isObject(value)) return false;
  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.createdAt !== 'number' ||
    typeof value.modifiedAt !== 'number'
  ) {
    return false;
  }
  if (value.type === 'file') {
    return typeof value.content === 'string' && typeof value.size === 'number';
  }
  if (value.type === 'folder') {
    return Array.isArray(value.children) && value.children.every(isFsNode);
  }
  return false;
};

const isFsFolderNode = (value: unknown): value is FsFolderNode =>
  isFsNode(value) && value.type === 'folder';

const isTrashItem = (value: unknown): value is TrashItem =>
  isObject(value) &&
  typeof value.id === 'string' &&
  typeof value.originalPath === 'string' &&
  typeof value.originalParent === 'string' &&
  typeof value.deletedAt === 'number' &&
  isFsNode(value.node);

const isMedium = (value: unknown): value is FsMedium =>
  isObject(value) &&
  typeof value.id === 'string' &&
  typeof value.kind === 'string' &&
  value.kind in DRIVE_OF &&
  typeof value.isInserted === 'boolean' &&
  typeof value.capacity === 'number' &&
  (value.root === null || isFsFolderNode(value.root));

const isPersistedFs = (value: unknown): value is PersistedFs =>
  isObject(value) &&
  isFsFolderNode(value.root) &&
  Array.isArray(value.trash) &&
  value.trash.every(isTrashItem) &&
  (value.media === undefined || (Array.isArray(value.media) && value.media.every(isMedium)));

/** Sérialise l'état du FS en chaîne JSON. */
export const serializeFs = (state: PersistedFs): string => JSON.stringify(state);

/** Désérialise et valide une chaîne JSON. Renvoie `null` en cas de forme invalide. */
export const deserializeFs = (raw: string): PersistedFs | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPersistedFs(parsed) ? parsed : null;
  } catch {
    // JSON illisible : on ignore et on laisse l'appelant retomber sur le seed.
    return null;
  }
};

/** Version du contenu fourni ; à augmenter quand de nouveaux exemples s'ajoutent. */
const CONTENT_VERSION = 7;

/** Pistes du CD audio, composées par le projet (`common/sound/score.ts`). */
const DISC_TRACKS = Object.keys(COMPOSITIONS);

/** Construit un état de FS neuf (arborescence initiale + corbeille vide). */
export const createInitialFs = (machine: MachineId = currentMachine()): LoadedFs => {
  const now = Date.now();
  const root = createInitialRoot(now, machine);
  restoreSystemFiles(root, now);
  addSamplePictures(root, now);
  addSampleMusic(root, now);
  addSampleFavorites(root, now);
  shareDocuments(root, now, machine);
  return { root, trash: [], media: createMedia(now, DISC_TRACKS), version: CONTENT_VERSION };
};

/** Complète un disque enregistré par une version précédente du site. */
export const upgradeFs = (fs: PersistedFs, machine: MachineId = currentMachine()): LoadedFs => {
  const now = Date.now();
  const isOutdated = (fs.version ?? 1) < CONTENT_VERSION;
  if (isOutdated && fs.root.fileSystem !== 'none') restoreSystemFiles(fs.root, now);
  // Les images d'origine remplacent les dessins ; qui les avait supprimés ne les revoit pas.
  const hadSamples = (fs.version ?? 1) < 5 && removeFormerSamples(fs.root);
  if (hadSamples || (fs.version ?? 1) < 2) addSamplePictures(fs.root, now);
  if ((fs.version ?? 1) < 3) addSampleMusic(fs.root, now);
  if ((fs.version ?? 1) < 4) addSampleFavorites(fs.root, now);
  if ((fs.version ?? 1) < 7) shareDocuments(fs.root, now, machine);
  const media = fs.media ?? createMedia(now, DISC_TRACKS);
  return { ...fs, media: isOutdated ? media.map((medium) => refreshSystemDisc(medium, now)) : media, version: CONTENT_VERSION };
};

let storage: DiskStorage | null = null;
/** Cette page regarde l'ordinateur sans le faire marcher : elle ne touche pas à son disque. */
let isReadOnly = false;

export const protectDisk = (): void => {
  isReadOnly = true;
};

const formerDisk = (): PersistedFs | null => {
  try {
    const raw = machineStorage.getItem(FS_STORAGE_KEY);
    return raw === null ? null : deserializeFs(raw);
  } catch {
    // Mode privé / accès localStorage refusé.
    return null;
  }
};

/** Prévenu quand le disque vient d'être écrit. */
let onSaved: () => void = () => undefined;
export const onDiskSaved = (listener: () => void): void => {
  onSaved = listener;
};

/** Un enregistrement vient de réussir ou d'échouer. */
const report = (isSaved: boolean): void => {
  if (isSaved) onSaved();
  if (useDiskSpaceStore.getState().isFull === isSaved) useDiskSpaceStore.setState({ isFull: !isSaved });
};

/** Ouvre le disque ; à attendre avant de charger l'application, qui le lit aussitôt. */
export const openDisk = async (): Promise<void> => {
  try {
    storage = await openDiskStorage(report);
  } catch {
    // Pas d'IndexedDB ici : le localStorage, plus petit, prend le relais.
    storage = null;
  }
};

/** Charge le disque enregistré, ou en crée un neuf. */
export const loadFs = (): LoadedFs => {
  if (typeof window === 'undefined') return createInitialFs();
  if (storage && isPersistedFs(storage.stored)) return upgradeFs(storage.stored);
  const former = formerDisk();
  const disk = former ? upgradeFs(former) : createInitialFs();
  if (storage) {
    storage.save(disk);
    // L'ancienne copie ne part qu'une fois la nouvelle bien écrite.
    void storage.flush().then((isSaved) => isSaved && machineStorage.removeItem(FS_STORAGE_KEY));
  }
  return disk;
};

/** Enregistre le disque ; un échec se voit dans `diskSpaceStore`. */
export const saveFs = ({ root, trash, media }: PersistedFs): void => {
  if (typeof window === 'undefined' || isReadOnly) return;
  const state = { root, trash, media, version: CONTENT_VERSION };
  if (storage) {
    storage.save(state);
    return;
  }
  try {
    machineStorage.setItem(FS_STORAGE_KEY, serializeFs(state));
    report(true);
  } catch {
    report(false);
  }
};

/**
 * Travaille sur le disque d'un autre ordinateur, dont aucune page ne s'occupe :
 * il est créé ou complété s'il le faut, puis `change` le modifie. Faux si rien n'a pu être écrit.
 */
export const changeDiskOf = async (machine: MachineId, change?: (disk: PersistedFs) => void): Promise<boolean> => {
  const other = await openDiskStorage(() => undefined, machine);
  const isReady = isPersistedFs(other.stored) && other.stored.version === CONTENT_VERSION;
  try {
    if (isReady && !change) return true;
    const disk = isPersistedFs(other.stored) ? upgradeFs(other.stored, machine) : createInitialFs(machine);
    change?.(disk);
    other.save(disk);
    return await other.flush();
  } finally {
    other.close();
  }
};

/** Attend que le disque soit écrit, avant de recharger la page. */
export const flushFs = async (): Promise<boolean> => (storage ? storage.flush() : !useDiskSpaceStore.getState().isFull);
