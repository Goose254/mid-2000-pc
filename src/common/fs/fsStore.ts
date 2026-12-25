/**
 * Store Zustand du système de fichiers virtuel.
 *
 * L'état porte l'arbre du disque dur (`root`), les disques amovibles (`media`)
 * et la Corbeille (`trash`), enregistrés
 * à chaque mutation (`persistence.ts`). Les lectures (`stat`, `readDir`, `readFile`)
 * sont sans effet de bord ; les écritures travaillent sur un CLONE de l'arbre
 * puis remplacent l'état (immutabilité à la frontière du store), ce qui rend les
 * mutations d'un arbre profondément imbriqué à la fois simples et sûres.
 */
import { noteRead, noteWrite } from '../machine/activity';
import { systemNow } from '../utils/systemClock';
import { create } from 'zustand';
import { FsError } from './errors';
import { isInUse } from './locks';
import { AnyDisk, DRIVE_OF, emptyVolume, isRecordable, isRemovable, isValidLabel, mediumIn, occupiedBytes, shareRoot, volumeRoot } from './media';
import { createInitialFs, loadFs, saveFs } from './persistence';
import { applyChanges, diffFolder, findShares, FsChange, sameName, stopSharing } from './shares';
import {
  DRIVE,
  DriveLetter,
  DRIVES,
  NetworkLetter,
  assertValidName,
  childPath,
  isSameOrDescendant,
  joinSegments,
  normalizePath,
  splitPath,
} from './paths';
import {
  cloneNode,
  createFileNode,
  createFolderNode,
  findChild,
  generateNodeId,
  reassignIds,
  resolveNode,
} from './tree';
import { FsAttributes, FsDirEntry, FsFolderNode, FolderLook, FolderShare, FsMedium, FsNode, FsStat, NetworkDisk, TrashItem } from './types';

/** Le disque dur, la boîte de disques et le reflet du réseau. */
type Disk = AnyDisk & { network: NetworkDisk };

/** Résout un nœud à partir d'un chemin (peut lever EINVAL si chemin invalide). */
const resolveByPath = (disk: Disk, path: string): FsNode | null => {
  const volume = volumeRoot(disk, path);
  return volume && resolveNode(volume, splitPath(path).segments);
};

/** Racine d'un volume, ou l'erreur qui dit pourquoi on ne peut pas le lire. */
const readable = (disk: Disk, path: string): FsFolderNode => {
  const { drive } = splitPath(path);
  const volume = volumeRoot(disk, path);
  if (volume) return volume;
  if (/^[a-z]:$/i.test(drive) && !DRIVES.some((letter) => letter === drive) && !disk.network?.drives[drive as NetworkLetter]) throw new FsError('EINVAL', `Lecteur inconnu : ${drive}`, path);
  if (!DRIVES.some((letter) => letter === drive)) throw new FsError('ENETPATH', `Partage introuvable : ${drive}`, path);
  if (disk.offline?.some((letter) => letter === drive)) throw new FsError('EINVAL', `Lecteur absent : ${drive}`, path);
  throw new FsError(mediumIn(disk.media, drive) ? 'EUNFORMATTED' : 'ENOTREADY', `Lecteur illisible : ${drive}`, path);
};

/** Copie détachée d'un nœud, avec ses propres identifiants. */
const freshCopy = (node: FsNode): FsNode => {
  const copy = cloneNode(node);
  reassignIds(copy, systemNow());
  return copy;
};

/** Un programme qui tourne ne se laisse ni effacer, ni remplacer. */
const assertFree = (node: FsNode, path: string): void => {
  if (isInUse(node)) throw new FsError('EBUSY', `Fichier en cours d'utilisation : ${path}`, path);
};

/** Nom d'un élément à venir, dont on ne demande que s'il aurait le droit d'exister. */
const NEW = '\u0000';

/**
 * Racine d'un volume où l'on va écrire à cet endroit. Un CD pressé refuse ;
 * un CD inscriptible n'accepte que des fichiers nouveaux, à sa racine ou dans
 * ce qui attend encore d'être gravé.
 */
const writable = (disk: Disk, path: string): FsFolderNode => {
  const volume = readable(disk, path);
  const { drive, segments } = splitPath(path);
  if (shareRoot(disk, path)?.share?.isWritable === false) throw new FsError('EACCES', `Partage en lecture seule : ${drive}`, path);
  const medium = mediumIn(disk.media, drive);
  if (!medium || medium.kind === 'floppy' || medium.kind === 'usb') return volume;
  const burned = segments.length > 0 ? findChild(volume, segments[0]) : undefined;
  if (!isRecordable(medium) || (burned && !burned.pending)) throw new FsError('EREADONLYDISK', `Disque en lecture seule : ${drive}`, path);
  return volume;
};

/** Ce qui vient d'arriver à la racine d'un CD inscriptible attend la gravure ; un disque ne déborde pas. */
const settle = (before: FsMedium[], after: FsMedium[]): void =>
  after.forEach((medium, index) => {
    if (!medium.isInserted || !medium.root) return;
    if (isRecordable(medium)) {
      const known = new Set(before[index]?.root?.children.map(({ id }) => id));
      medium.root.children.forEach((child) => {
        if (!known.has(child.id)) child.pending = true;
      });
    }
    if (occupiedBytes(medium.root) > medium.capacity) throw new FsError('ENOSPC', `Disque plein : ${medium.id}`);
  });

/** Construit un `FsStat` à partir d'un nœud et de son chemin normalisé. */
const toStat = (node: FsNode, path: string): FsStat => ({
  name: node.name,
  type: node.type,
  size: node.type === 'file' ? node.size : 0,
  createdAt: node.createdAt,
  modifiedAt: node.modifiedAt,
  readOnly: node.readOnly ?? false,
  hidden: node.hidden ?? false,
  ...(node.pending && { pending: true }),
  ...(node.type === 'folder' && node.share && { isShared: true }),
  path,
});

/** Ordre d'affichage : dossiers d'abord, puis tri alphabétique insensible à la casse. */
const compareNodes = (a: FsNode, b: FsNode): number => {
  if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
  return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
};

const NO_NETWORK: NetworkDisk = { selfNames: [], names: [], shares: [], drives: {} };

/** Prévenu de ce qui change dans un dossier partagé de l'autre ordinateur ; `common/network/shares.ts` le lui fait savoir. */
let reportToNetwork: (share: string, changes: FsChange[]) => void = () => undefined;
export const onNetworkWrite = (listener: typeof reportToNetwork): void => {
  reportToNetwork = listener;
};

export interface FsState {
  /** Racine du lecteur `C:`. */
  root: FsFolderNode;
  /** Corbeille (éléments supprimés, restaurables). */
  trash: TrashItem[];
  /** Disquettes, CD et clé USB, insérés ou dans leur boîte. */
  media: FsMedium[];
  /** Dossiers partagés de l'autre ordinateur, et lecteurs réseau. */
  network: NetworkDisk;
  /** Lecteurs dont le matériel ne répond pas (`common/drivers`). */
  offline: DriveLetter[];

  // --- Lecture ---
  /** Nœud à ce chemin, `null` s'il n'existe pas ou si le lecteur est vide. */
  node: (path: string) => FsNode | null;
  /** Métadonnées d'un nœud, ou `null` si le chemin (valide) n'existe pas. */
  stat: (path: string) => FsStat | null;
  /** Vrai si le chemin existe (tolérant : `false` sur chemin invalide). */
  exists: (path: string) => boolean;
  /** Liste des entrées d'un dossier (triées). Lève ENOENT / ENOTDIR. */
  readDir: (path: string) => FsDirEntry[];
  /** Contenu texte d'un fichier. Lève ENOENT / EISDIR. */
  readFile: (path: string) => string;
  /** Image d'un fichier (data URL, ou `builtin:<nom>` pour une image fournie) ; `null` s'il n'en contient pas. */
  readImage: (path: string) => string | null;

  // --- Écriture / structure ---
  /**
   * Crée ou écrase un fichier ; met à jour taille et date de modification.
   * `dataUrl` porte le contenu d'une image ou d'un son.
   */
  writeFile: (path: string, content: string, dataUrl?: string) => void;
  /** Crée un dossier déjà rempli ; son nom doit être libre. */
  addFolder: (path: string, children: FsNode[]) => void;
  /** Crée un dossier (récursif optionnel). */
  mkdir: (path: string, options?: { recursive?: boolean }) => void;
  /** Renomme un nœud (dans son dossier courant). */
  rename: (path: string, newName: string) => void;
  /** Modifie les attributs d'un nœud. */
  setAttributes: (path: string, attributes: FsAttributes) => void;
  /** Déplace un nœud dans un dossier destination (nom conservé). */
  move: (src: string, destDir: string, isReplacing?: boolean) => void;
  /** Copie (profonde) un nœud dans un dossier destination (nom optionnel). */
  copy: (src: string, destDir: string, newName?: string, isReplacing?: boolean) => void;

  // --- Corbeille ---
  /** Envoie un nœud à la Corbeille (pas de suppression sèche par défaut). */
  remove: (path: string) => void;
  /** Restaure un élément de la Corbeille à son emplacement d'origine. */
  restore: (trashItemId: string) => void;
  /** Supprime définitivement des éléments de la Corbeille. */
  deleteFromTrash: (trashItemIds: string[]) => void;
  /** Vide la Corbeille (suppression définitive de tout son contenu). */
  emptyTrash: () => void;
  /** Supprime définitivement un nœud, sans passer par la Corbeille. */
  deletePermanently: (path: string) => void;
  /** Copie de la liste des éléments en Corbeille. */
  listTrash: () => TrashItem[];

  /** Onglet « Personnaliser » : l'apparence d'un dossier, et au besoin de tout ce qu'il contient. */
  setFolderLook: (path: string, look: FolderLook, isRecursive?: boolean) => void;

  // --- Réseau ---
  /** Partage un dossier du disque dur, ou cesse de le partager. */
  setShare: (path: string, share: FolderShare | null) => void;
  /** Applique ce que l'autre ordinateur a fait dans un dossier partagé d'ici. */
  receiveChanges: (share: string, changes: FsChange[]) => void;
  /** Le reflet du réseau a changé. */
  setNetwork: (network: Partial<NetworkDisk>) => void;
  /** Des lecteurs disparaissent de Windows, ou y reviennent ; leur disque y reste. */
  setOffline: (drives: DriveLetter[]) => void;

  // --- Lecteurs amovibles ---
  /** Glisse un disque dans son lecteur, à la place de celui qui y était. */
  insertMedium: (id: string) => void;
  /** Vide un lecteur. */
  /** `rest` : ce qui reste du disque, si on l'a retiré avant la fin des écritures. */
  ejectDrive: (drive: DriveLetter, rest?: FsFolderNode) => void;
  /** Efface tout et prépare le disque inséré, avec `files` pour seul contenu. */
  formatDrive: (drive: DriveLetter, label?: string, files?: FsNode[]) => void;
  /** Remplace le contenu d'un disque, dans son lecteur ou non : ce qu'un autre système y a écrit, ou plus rien de lisible. */
  rewriteMedium: (id: string, root: FsFolderNode | null) => void;
  /** Nom de volume d'un lecteur. */
  setVolumeLabel: (drive: DriveLetter, label: string) => void;
  /** Grave ce qui attend sur le CD inséré. */
  burnDisc: (label: string) => void;
  /** Met des copies de ces fichiers en attente sur le CD inséré. */
  addToDisc: (files: FsNode[]) => void;
  /** Retire du CD les fichiers en attente de gravure. */
  discardPending: () => void;

  // --- Maintenance ---
  /** Réinitialise le FS à l'arborescence initiale (corbeille vidée). */
  reset: () => void;
  /** Remplace tout le disque dur : restauration, formatage, installation. */
  replaceRoot: (root: FsFolderNode, keepsTrash?: boolean) => void;
}

export const useFsStore = create<FsState>((set, get) => {
  const initial = loadFs();
  // Amorce la persistance au premier lancement (comme `usersStore`).
  saveFs(initial);

  /**
   * Applique une mutation sur un clone de l'état puis persiste le résultat.
   * Si `mutate` lève une erreur, l'état n'est pas modifié (aucun `set` validé).
   */
  const applyMutation = (
    mutate: (disk: Disk, trash: TrashItem[]) => Disk & { trash: TrashItem[] },
  ): void => {
    set((state) => {
      const disk = { root: cloneNode(state.root), media: structuredClone(state.media), network: { ...state.network, shares: state.network.shares.map(cloneNode) }, offline: state.offline };
      const trash = state.trash.slice();
      const next = mutate(disk, trash);
      settle(state.media, next.media);
      saveFs(next);
      noteWrite();
      next.network?.shares.forEach((folder, index) => {
        const changes = diffFolder(state.network.shares[index], folder);
        if (changes.length > 0) reportToNetwork(folder.share!.name, changes);
      });
      return next;
    });
  };

  return {
    root: initial.root,
    trash: initial.trash,
    media: initial.media,
    network: NO_NETWORK,
    offline: [],
    setOffline: (offline) => set({ offline }),
    node: (path) => {
      try {
        return resolveByPath(get(), path);
      } catch {
        return null;
      }
    },

    // ------------------------------------------------------------------
    // Lecture
    // ------------------------------------------------------------------
    stat: (path) => {
      const node = resolveByPath(get(), path);
      return node ? toStat(node, normalizePath(path)) : null;
    },

    exists: (path) => {
      try {
        return resolveByPath(get(), path) !== null;
      } catch {
        // Chemin invalide : considéré comme inexistant.
        return false;
      }
    },

    readDir: (path) => {
      const normalized = normalizePath(path);
      const node = resolveNode(readable(get(), path), splitPath(path).segments);
      if (!node) throw new FsError('ENOENT', `Dossier introuvable : ${path}`, path);
      if (node.type !== 'folder') throw new FsError('ENOTDIR', `N'est pas un dossier : ${path}`, path);
      noteRead(normalized);
      return [...node.children].sort(compareNodes).map((child) => toStat(child, childPath(normalized, child.name)));
    },

    readFile: (path) => {
      const node = resolveByPath(get(), path);
      if (!node) throw new FsError('ENOENT', `Fichier introuvable : ${path}`, path);
      if (node.type !== 'file') throw new FsError('EISDIR', `N'est pas un fichier : ${path}`, path);
      noteRead(normalizePath(path), node.size);
      return node.content;
    },

    readImage: (path) => {
      const node = resolveByPath(get(), path);
      if (node?.type !== 'file') return null;
      return node.dataUrl ?? (node.content.startsWith('builtin:') ? node.content : null);
    },

    // ------------------------------------------------------------------
    // Écriture / structure
    // ------------------------------------------------------------------
    writeFile: (path, content, dataUrl) =>
      applyMutation((disk, trash) => {
        const { segments } = splitPath(path);
        if (segments.length === 0) {
          throw new FsError('EINVAL', 'Chemin de fichier invalide', path);
        }
        const name = segments[segments.length - 1];
        assertValidName(name);
        const parent = resolveNode(writable(disk, path), segments.slice(0, -1));
        if (!parent) throw new FsError('ENOENT', `Dossier parent introuvable : ${path}`, path);
        if (parent.type !== 'folder') throw new FsError('ENOTDIR', `N'est pas un dossier : ${path}`, path);

        const now = systemNow();
        const file = createFileNode(name, content, now, dataUrl);
        const existing = findChild(parent, name);
        if (existing) {
          if (existing.type !== 'file') throw new FsError('EISDIR', `N'est pas un fichier : ${path}`, path);
          if (existing.readOnly) throw new FsError('EREADONLY', `Fichier en lecture seule : ${path}`, path);
          assertFree(existing, path);
          existing.content = content;
          existing.dataUrl = file.dataUrl;
          existing.size = file.size;
          existing.modifiedAt = now;
        } else {
          parent.children.push(file);
        }
        parent.modifiedAt = now;
        return { ...disk, trash };
      }),

    addFolder: (path, children) => {
      get().mkdir(path);
      applyMutation((disk, trash) => {
        const folder = resolveNode(writable(disk, path), splitPath(path).segments) as FsFolderNode;
        folder.children = children.map(freshCopy);
        return { ...disk, trash };
      });
    },

    mkdir: (path, options) =>
      applyMutation((disk, trash) => {
        const { segments } = splitPath(path);
        if (segments.length === 0) {
          throw new FsError('EEXIST', 'La racine existe déjà', path);
        }
        const now = systemNow();

        if (options?.recursive) {
          let current: FsFolderNode = writable(disk, path);
          for (const segment of segments) {
            assertValidName(segment);
            const existing = findChild(current, segment);
            if (existing) {
              if (existing.type !== 'folder') {
                throw new FsError('ENOTDIR', `Un fichier bloque la création : ${segment}`, path);
              }
              current = existing;
            } else {
              const created = createFolderNode(segment, now);
              current.children.push(created);
              current.modifiedAt = now;
              current = created;
            }
          }
          return { ...disk, trash };
        }

        const name = segments[segments.length - 1];
        assertValidName(name);
        const parent = resolveNode(writable(disk, path), segments.slice(0, -1));
        if (!parent) throw new FsError('ENOENT', `Dossier parent introuvable : ${path}`, path);
        if (parent.type !== 'folder') throw new FsError('ENOTDIR', `N'est pas un dossier : ${path}`, path);
        if (findChild(parent, name)) throw new FsError('EEXIST', `Le nom existe déjà : ${path}`, path);
        parent.children.push(createFolderNode(name, now));
        parent.modifiedAt = now;
        return { ...disk, trash };
      }),

    rename: (path, newName) =>
      applyMutation((disk, trash) => {
        assertValidName(newName);
        const { segments } = splitPath(path);
        if (segments.length === 0) throw new FsError('EPERM', 'Impossible de renommer la racine', path);
        const parent = resolveNode(writable(disk, path), segments.slice(0, -1));
        if (!parent || parent.type !== 'folder') {
          throw new FsError('ENOENT', `Élément introuvable : ${path}`, path);
        }
        const node = findChild(parent, segments[segments.length - 1]);
        if (!node) throw new FsError('ENOENT', `Élément introuvable : ${path}`, path);

        const collision = parent.children.find(
          (child) => child !== node && child.name.toLowerCase() === newName.toLowerCase(),
        );
        if (collision) throw new FsError('EEXIST', `Le nom existe déjà : ${newName}`, path);

        const now = systemNow();
        node.name = newName;
        node.modifiedAt = now;
        parent.modifiedAt = now;
        return { ...disk, trash };
      }),

    setAttributes: (path, attributes) =>
      applyMutation((disk, trash) => {
        writable(disk, path);
        const node = resolveByPath(disk, path);
        if (!node) throw new FsError('ENOENT', `Élément introuvable : ${path}`, path);
        Object.assign(node, attributes);
        return { ...disk, trash };
      }),

    move: (src, destDir, isReplacing = false) =>
      applyMutation((disk, trash) => {
        const srcSegments = splitPath(src).segments;
        if (srcSegments.length === 0) throw new FsError('EPERM', 'Impossible de déplacer la racine', src);
        if (isSameOrDescendant(normalizePath(src), normalizePath(destDir))) {
          throw new FsError('EPERM', `Déplacement d'un dossier dans lui-même : ${src}`, src);
        }
        const srcParent = resolveNode(writable(disk, src), srcSegments.slice(0, -1));
        if (!srcParent || srcParent.type !== 'folder') {
          throw new FsError('ENOENT', `Source introuvable : ${src}`, src);
        }
        const node = findChild(srcParent, srcSegments[srcSegments.length - 1]);
        if (!node) throw new FsError('ENOENT', `Source introuvable : ${src}`, src);

        const dest = resolveNode(writable(disk, childPath(destDir, NEW)), splitPath(destDir).segments);
        if (!dest) throw new FsError('ENOENT', `Destination introuvable : ${destDir}`, destDir);
        if (dest.type !== 'folder') throw new FsError('ENOTDIR', `La destination n'est pas un dossier : ${destDir}`, destDir);

        // Déjà dans le dossier cible : aucune opération nécessaire.
        if (dest === srcParent) return { ...disk, trash };

        const replaced = findChild(dest, node.name);
        if (replaced && isReplacing) assertFree(replaced, destDir);
        if (replaced && isReplacing && replaced.type === node.type) dest.children = dest.children.filter((child) => child !== replaced);
        else if (replaced) {
          throw new FsError('EEXIST', `Le nom existe déjà dans la destination : ${node.name}`, destDir);
        }

        const now = systemNow();
        srcParent.children = srcParent.children.filter((child) => child !== node);
        srcParent.modifiedAt = now;
        // « À graver » ne vaut que sur le CD.
        delete node.pending;
        stopSharing(node);
        dest.children.push(node);
        dest.modifiedAt = now;
        return { ...disk, trash };
      }),

    copy: (src, destDir, newName, isReplacing = false) =>
      applyMutation((disk, trash) => {
        const srcSegments = splitPath(src).segments;
        if (srcSegments.length === 0) throw new FsError('EPERM', 'Impossible de copier la racine', src);
        const srcParent = resolveNode(readable(disk, src), srcSegments.slice(0, -1));
        if (!srcParent || srcParent.type !== 'folder') {
          throw new FsError('ENOENT', `Source introuvable : ${src}`, src);
        }
        const node = findChild(srcParent, srcSegments[srcSegments.length - 1]);
        if (!node) throw new FsError('ENOENT', `Source introuvable : ${src}`, src);

        const dest = resolveNode(writable(disk, childPath(destDir, NEW)), splitPath(destDir).segments);
        if (!dest) throw new FsError('ENOENT', `Destination introuvable : ${destDir}`, destDir);
        if (dest.type !== 'folder') throw new FsError('ENOTDIR', `La destination n'est pas un dossier : ${destDir}`, destDir);

        // Nom cible (défaut : nom de la source). Permet « Coller » dans le même
        // dossier via un nom « Copie de … » sans conflit.
        const targetName = newName ?? node.name;
        assertValidName(targetName);

        if (node.type === 'folder' && isSameOrDescendant(normalizePath(src), normalizePath(destDir))) {
          throw new FsError('EPERM', `Copie d'un dossier dans lui-même : ${src}`, src);
        }
        const replaced = findChild(dest, targetName);
        if (replaced === node && isReplacing) return { ...disk, trash };
        if (replaced && isReplacing) assertFree(replaced, destDir);
        if (replaced && isReplacing && replaced.type === node.type) dest.children = dest.children.filter((child) => child !== replaced);
        else if (replaced) {
          throw new FsError('EEXIST', `Le nom existe déjà dans la destination : ${targetName}`, destDir);
        }

        const now = systemNow();
        const copyNode = cloneNode(node);
        reassignIds(copyNode, now);
        copyNode.name = targetName;
        delete copyNode.pending;
        stopSharing(copyNode);
        dest.children.push(copyNode);
        dest.modifiedAt = now;
        return { ...disk, trash };
      }),

    // ------------------------------------------------------------------
    // Corbeille
    // ------------------------------------------------------------------
    remove: (path) =>
      applyMutation((disk, trash) => {
        const { segments } = splitPath(path);
        if (segments.length === 0) throw new FsError('EPERM', 'Impossible de supprimer la racine', path);
        const parent = resolveNode(writable(disk, path), segments.slice(0, -1));
        if (!parent || parent.type !== 'folder') {
          throw new FsError('ENOENT', `Élément introuvable : ${path}`, path);
        }
        const node = findChild(parent, segments[segments.length - 1]);
        if (!node) throw new FsError('ENOENT', `Élément introuvable : ${path}`, path);

        assertFree(node, path);
        const now = systemNow();
        parent.children = parent.children.filter((child) => child !== node);
        parent.modifiedAt = now;
        stopSharing(node);
        // Disquette, CD, clé et réseau n'ont pas de Corbeille.
        if (isRemovable(path)) return { ...disk, trash };

        const trashItem: TrashItem = {
          id: generateNodeId(),
          node,
          originalPath: joinSegments(segments),
          originalParent: joinSegments(segments.slice(0, -1)),
          deletedAt: now,
        };
        return { ...disk, trash: [...trash, trashItem] };
      }),

    restore: (trashItemId) =>
      applyMutation((disk, trash) => {
        const item = trash.find((entry) => entry.id === trashItemId);
        if (!item) throw new FsError('ENOENT', `Élément de corbeille introuvable : ${trashItemId}`);

        const parent = resolveNode(disk.root, splitPath(item.originalParent).segments);
        if (!parent) {
          throw new FsError('ENOENT', `Dossier d'origine introuvable : ${item.originalParent}`, item.originalParent);
        }
        if (parent.type !== 'folder') {
          throw new FsError('ENOTDIR', `L'emplacement d'origine n'est pas un dossier : ${item.originalParent}`, item.originalParent);
        }
        if (findChild(parent, item.node.name)) {
          throw new FsError('EEXIST', `Un élément du même nom existe déjà : ${item.node.name}`, item.originalPath);
        }

        const now = systemNow();
        parent.children.push(item.node);
        parent.modifiedAt = now;
        return { ...disk, trash: trash.filter((entry) => entry.id !== trashItemId) };
      }),

    deleteFromTrash: (trashItemIds) =>
      applyMutation((disk, trash) => ({ ...disk, trash: trash.filter((item) => !trashItemIds.includes(item.id)) })),

    emptyTrash: () => {
      set((state) => {
        const next = { root: state.root, media: state.media, trash: [] };
        saveFs(next);
        return next;
      });
    },

    setFolderLook: (path, look, isRecursive = false) =>
      applyMutation((disk, trash) => {
        const node = resolveNode(writable(disk, path), splitPath(path).segments);
        if (node?.type !== 'folder') throw new FsError('ENOTDIR', `N'est pas un dossier : ${path}`, path);
        node.look = look;
        const spread = (folder: FsFolderNode): void =>
          folder.children.forEach((child) => {
            if (child.type !== 'folder') return;
            child.look = { ...child.look, template: look.template };
            spread(child);
          });
        if (isRecursive) spread(node);
        return { ...disk, trash };
      }),

    setShare: (path, share) =>
      applyMutation((disk, trash) => {
        const node = resolveNode(disk.root, splitPath(path).segments);
        if (splitPath(path).drive !== DRIVE || node?.type !== 'folder') throw new FsError('ENOTDIR', `Ne se partage pas : ${path}`, path);
        if (!share) delete node.share;
        else {
          if (findShares(disk.root).some(({ folder }) => folder !== node && sameName(folder.share.name, share.name))) {
            throw new FsError('EEXIST', `Nom de partage déjà pris : ${share.name}`, path);
          }
          node.share = share;
        }
        return { ...disk, trash };
      }),

    receiveChanges: (share, changes) =>
      applyMutation((disk, trash) => {
        const target = findShares(disk.root).find(({ folder }) => sameName(folder.share.name, share));
        if (target?.folder.share.isWritable) applyChanges(target.folder, changes);
        return { ...disk, trash };
      }),

    // Les vues relisent les dossiers quand `root` change : il change avec tout ce qu'on peut y voir.
    setNetwork: (network) => set((state) => ({ network: { ...state.network, ...network }, root: { ...state.root } })),

    insertMedium: (id) =>
      applyMutation((disk, trash) => {
        const inserted = disk.media.find((medium) => medium.id === id);
        if (!inserted) throw new FsError('ENOENT', `Disque inconnu : ${id}`);
        disk.media.forEach((medium) => {
          if (DRIVE_OF[medium.kind] === DRIVE_OF[inserted.kind]) medium.isInserted = medium === inserted;
        });
        return { ...disk, trash };
      }),

    ejectDrive: (drive, rest) =>
      applyMutation((disk, trash) => {
        const medium = mediumIn(disk.media, drive);
        if (!medium) throw new FsError('ENOTREADY', `Lecteur vide : ${drive}`);
        medium.isInserted = false;
        if (rest) medium.root = cloneNode(rest);
        return { ...disk, trash };
      }),

    formatDrive: (drive, label, files = []) =>
      applyMutation((disk, trash) => {
        const medium = mediumIn(disk.media, drive);
        if (!medium) throw new FsError(drive === DRIVE ? 'EPERM' : 'ENOTREADY', `Formatage impossible : ${drive}`);
        // Un CD ne se formate pas, sauf le réinscriptible, qui s'efface.
        if (medium.kind !== 'floppy' && medium.kind !== 'usb' && medium.kind !== 'cdrw') throw new FsError('EREADONLYDISK', `Formatage impossible : ${drive}`);
        medium.root = { ...emptyVolume(systemNow(), label), children: files };
        return { ...disk, trash };
      }),

    rewriteMedium: (id, root) =>
      applyMutation((disk, trash) => ({ ...disk, media: disk.media.map((medium) => (medium.id === id ? { ...medium, root: root && cloneNode(root) } : medium)), trash })),

    setVolumeLabel: (drive, label) =>
      applyMutation((disk, trash) => {
        const medium = mediumIn(disk.media, drive);
        if (!isValidLabel(label, medium?.kind ?? 'disk')) throw new FsError('EINVAL', `Nom de volume invalide : ${label}`);
        const volume = readable(disk, joinSegments([], drive));
        if (medium && medium.kind !== 'floppy' && medium.kind !== 'usb') throw new FsError('EREADONLYDISK', `Disque en lecture seule : ${drive}`);
        volume.label = label || undefined;
        return { ...disk, trash };
      }),

    burnDisc: (label) =>
      applyMutation((disk, trash) => {
        const medium = mediumIn(disk.media, 'D:');
        if (!medium?.root) throw new FsError('ENOTREADY', 'Lecteur vide : D:');
        if (!isRecordable(medium)) throw new FsError('EREADONLYDISK', 'CD non inscriptible');
        medium.root.children.forEach((child) => delete child.pending);
        medium.root.label = label || undefined;
        // La tour de CD vierges ne se vide jamais.
        if (medium.kind === 'cdr' && !disk.media.some(({ kind, root }) => kind === 'cdr' && root?.children.length === 0)) {
          disk.media.push({ ...medium, id: `cd-r-${disk.media.length}`, isInserted: false, root: emptyVolume(systemNow()) });
        }
        return { ...disk, trash };
      }),

    addToDisc: (files) =>
      applyMutation((disk, trash) => {
        const volume = readable(disk, 'D:\\');
        const names = new Set(files.map(({ name }) => name.toLowerCase()));
        volume.children = [...volume.children.filter(({ name }) => !names.has(name.toLowerCase())), ...files.map(freshCopy)];
        return { ...disk, trash };
      }),

    discardPending: () =>
      applyMutation((disk, trash) => {
        const volume = mediumIn(disk.media, 'D:')?.root;
        if (volume) volume.children = volume.children.filter(({ pending }) => !pending);
        return { ...disk, trash };
      }),

    deletePermanently: (path) =>
      applyMutation((disk, trash) => {
        const { segments } = splitPath(path);
        if (segments.length === 0) throw new FsError('EPERM', 'Impossible de supprimer la racine', path);
        const parent = resolveNode(writable(disk, path), segments.slice(0, -1));
        if (!parent || parent.type !== 'folder') {
          throw new FsError('ENOENT', `Élément introuvable : ${path}`, path);
        }
        const node = findChild(parent, segments[segments.length - 1]);
        if (!node) throw new FsError('ENOENT', `Élément introuvable : ${path}`, path);

        assertFree(node, path);
        const now = systemNow();
        parent.children = parent.children.filter((child) => child !== node);
        parent.modifiedAt = now;
        return { ...disk, trash };
      }),

    listTrash: () => [...get().trash],

    // ------------------------------------------------------------------
    // Maintenance
    // ------------------------------------------------------------------
    reset: () => {
      const fresh = createInitialFs();
      saveFs(fresh);
      set({ root: fresh.root, trash: fresh.trash, media: fresh.media });
    },

    replaceRoot: (root, keepsTrash = false) => {
      const next = { root, media: get().media, trash: keepsTrash ? get().trash : [] };
      saveFs(next);
      set(next);
    },
  };
});
