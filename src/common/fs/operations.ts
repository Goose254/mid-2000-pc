/**
 * Opérations de fichiers communes au bureau, à l'Explorateur et aux boîtes
 * « Ouvrir » / « Enregistrer sous ». Les textes viennent du catalogue `common`
 * et chaque opération peut être annulée (voir `undoStore.ts`).
 */
import { playSound } from '../sound/playSound';
import i18n from 'i18next';
import { useFileClipboardStore } from '../stores/fileClipboardStore';
import { useRecycleBinStore } from '../stores/recycleBinStore';
import { FsError } from './errors';
import { useFsStore } from './fsStore';
import { isRemovable } from './media';
import { childPath, getBaseName, getParentPath, normalizePath } from './paths';
import { isSystemFile } from './systemFiles';
import { useUndoStore } from './undoStore';

const samePath = (a: string, b: string): boolean => normalizePath(a).toLowerCase() === normalizePath(b).toLowerCase();

/** Premier nom libre dans `dir` parmi ceux que propose `candidate(1)`, `candidate(2)`... */
const firstFreeName = (dir: string, candidate: (attempt: number) => string): string => {
  const fs = useFsStore.getState();
  let attempt = 1;
  while (fs.exists(childPath(dir, candidate(attempt)))) attempt += 1;
  return candidate(attempt);
};

export type NewEntryKind = 'folder' | 'text' | 'richText' | 'document' | 'bitmap' | 'wave' | 'archive';

/** Nom et extension de ce que crée le menu « Nouveau ». */
const NEW_ENTRIES: Record<NewEntryKind, { key: string; extension: string }> = {
  folder: { key: 'newFolder', extension: '' },
  text: { key: 'newTextDocument', extension: '.txt' },
  richText: { key: 'newRichText', extension: '.rtf' },
  document: { key: 'newDocument', extension: '.doc' },
  bitmap: { key: 'newBitmap', extension: '.bmp' },
  wave: { key: 'newWave', extension: '.wav' },
  archive: { key: 'newArchive', extension: '.zip' },
};

/** Crée un élément au nom libre (« Nouveau dossier (2) ») et retourne son chemin. */
export const createEntry = (dir: string, kind: NewEntryKind): string => {
  const { key, extension } = NEW_ENTRIES[kind];
  const base = i18n.t(`common:files.${key}`);
  const name = firstFreeName(dir, (n) => (n === 1 ? `${base}${extension}` : `${base} (${n})${extension}`));
  const path = childPath(dir, name);

  const fs = useFsStore.getState();
  if (kind === 'folder' || kind === 'archive') fs.mkdir(path);
  else fs.writeFile(path, '');
  useUndoStore.getState().push('create', () => fs.deletePermanently(path));
  return path;
};

/**
 * Crée dans `dir` un raccourci vers chaque élément : un fichier `.lnk` dont le
 * contenu est le chemin visé.
 */
export const createShortcuts = (targets: string[], dir: string): string | null => {
  const fs = useFsStore.getState();
  try {
    const created = targets.map((target) => {
      const base = i18n.t('common:files.shortcutTo', { name: getBaseName(target).replace(/\.lnk$/i, '') || `(${target[0]})` });
      const name = firstFreeName(dir, (n) => (n === 1 ? `${base}.lnk` : `${base} (${n}).lnk`));
      const path = childPath(dir, name);
      fs.writeFile(path, /\.lnk$/i.test(target) ? fs.readFile(target) : normalizePath(target));
      return path;
    });
    useUndoStore.getState().push('create', () => created.forEach(fs.deletePermanently));
    return null;
  } catch (error) {
    return fsErrorMessage(error);
  }
};

/** Message lisible pour une erreur du système de fichiers. */
export const fsErrorMessage = (error: unknown): string => {
  const known = ['EEXIST', 'EINVAL', 'EPERM', 'ENOENT', 'EREADONLY', 'ENOTREADY', 'EUNFORMATTED', 'EREADONLYDISK', 'ENOSPC', 'EACCES', 'EBUSY', 'ENETPATH'];
  const code = error instanceof FsError && known.includes(error.code) ? error.code : 'unknown';
  return i18n.t(`common:files.error.${code}`);
};

/** Question posée avant d'envoyer des éléments à la Corbeille, ou de les détruire. */
export const deleteQuestion = (names: string[], permanently = false): { title: string; text: string } => {
  const many = names.length > 1;
  const action = permanently ? 'delete' : 'trash';
  return {
    title: i18n.t(many ? 'common:files.deleteManyTitle' : 'common:files.deleteTitle'),
    text: i18n.t(`common:files.${action}${many ? 'Many' : 'One'}`, { name: names[0], total: names.length }),
  };
};

/** Une question Oui / Non à poser à l'utilisateur, ou une erreur à lui montrer. */
export interface FileQuestion {
  title: string;
  text: string;
  icon: 'warning' | 'error';
  /** Absent d'un simple message. */
  onConfirm?: () => void;
}

/**
 * Supprime des éléments, selon les propriétés de la Corbeille : elle peut être
 * contournée, et la confirmation désactivée.
 */
export const requestDeletion = (
  paths: string[],
  permanently: boolean,
  ask: (question: FileQuestion) => void,
  onDone: () => void
): void => {
  if (paths.length === 0) return;
  const { confirmDelete, bypassRecycleBin } = useRecycleBinStore.getState().options;
  // Disquette, CD et clé USB n'ont pas de Corbeille.
  const isPermanent = permanently || bypassRecycleBin || paths.some(isRemovable);
  const run = () => {
    try {
      if (isPermanent) paths.forEach(useFsStore.getState().deletePermanently);
      else trashFiles(paths);
      onDone();
    } catch (error) {
      ask({ title: i18n.t('common:files.deleteErrorTitle'), text: fsErrorMessage(error), icon: 'error' });
    }
  };
  if (!confirmDelete) run();
  else {
    const question = deleteQuestion(paths.map(getBaseName), isPermanent);
    const vital = paths.find(isSystemFile);
    if (vital) question.text = i18n.t('common:files.deleteSystem', { name: getBaseName(vital) });
    ask({ ...question, icon: 'warning', onConfirm: run });
  }
};

/** Envoie des éléments à la Corbeille. */
export const trashFiles = (paths: string[]): void => {
  const fs = useFsStore.getState();
  const before = new Set(fs.trash.map((item) => item.id));
  paths.filter(fs.exists).forEach((path) => fs.remove(path));
  const added = useFsStore.getState().trash.filter((item) => !before.has(item.id));
  if (added.length === 0) return;
  useUndoStore.getState().push('delete', () => added.forEach((item) => fs.restore(item.id)));
};

/**
 * Copie ou déplace des éléments dans un dossier. Une copie sur place devient
 * « Copie de... » ; un déplacement sur place ne change rien. Les éléments de
 * `replacing` prennent la place de leur homonyme ; deux dossiers se mélangent.
 * Retourne un message d'erreur, ou `null` si tout est passé.
 */
export const transferFiles = (paths: string[], dir: string, op: 'copy' | 'move', replacing: string[] = []): string | null => {
  const fs = useFsStore.getState();
  const errors: string[] = [];
  const undos: (() => void)[] = [];

  for (const source of paths) {
    const name = getBaseName(source);
    const parent = getParentPath(source);
    try {
      const isReplacing = replacing.includes(source) && !(parent !== null && samePath(parent, dir));
      if (isReplacing && fs.node(source)?.type === 'folder' && fs.node(childPath(dir, name))?.type === 'folder') {
        const children = fs.readDir(source).map(({ path }) => path);
        const failure = transferFiles(children, childPath(dir, name), op, children);
        if (failure) errors.push(failure);
        else if (op === 'move') fs.deletePermanently(source);
        continue;
      }
      if (isReplacing) {
        // Le fichier remplacé est perdu : Windows ne sait pas l'annuler.
        if (op === 'move') fs.move(source, dir, true);
        else fs.copy(source, dir, name, true);
        continue;
      }
      if (op === 'move') {
        if (parent === null || samePath(parent, dir)) continue;
        fs.move(source, dir);
        undos.push(() => fs.move(childPath(dir, name), parent));
        continue;
      }
      const isInPlace = parent !== null && samePath(parent, dir);
      const copyName = isInPlace
        ? firstFreeName(dir, (n) =>
            i18n.t(n === 1 ? 'common:files.copyOf' : 'common:files.copyNumberOf', { name, number: n })
          )
        : name;
      fs.copy(source, dir, copyName);
      undos.push(() => fs.deletePermanently(childPath(dir, copyName)));
    } catch (error) {
      errors.push(`${name} : ${fsErrorMessage(error)}`);
    }
  }

  if (undos.length > 0) useUndoStore.getState().push(op, () => undos.reverse().forEach((undo) => undo()));
  return errors.length > 0 ? errors.join('\n') : null;
};

/** Éléments dont le nom est déjà pris dans `dir` par un élément de même nature. */
export const conflictsIn = (paths: string[], dir: string): string[] => {
  const fs = useFsStore.getState();
  return paths.filter((source) => {
    const parent = getParentPath(source);
    if (parent === null || samePath(parent, dir)) return false;
    const existing = fs.node(childPath(dir, getBaseName(source)));
    return existing !== null && existing.type === fs.node(source)?.type;
  });
};

/** Range des copies de ces éléments dans un nouveau dossier compressé, à côté du premier ; retourne son chemin. Lève une `FsError`. */
export const compressFiles = (paths: string[]): string => {
  const fs = useFsStore.getState();
  const dir = getParentPath(paths[0]) ?? paths[0];
  const base = getBaseName(paths[0]);
  const stem = fs.stat(paths[0])?.type === 'file' ? base.replace(/\.[^.]+$/, '') || base : base.replace(/\.zip$/i, '');
  const archive = childPath(dir, firstFreeName(dir, (n) => (n === 1 ? `${stem}.zip` : `${stem} (${n}).zip`)));
  fs.mkdir(archive);
  try {
    paths.forEach((path) => fs.copy(path, archive));
  } catch (error) {
    fs.deletePermanently(archive);
    throw error;
  }
  useUndoStore.getState().push('create', () => fs.deletePermanently(archive));
  return archive;
};

/** Colle le presse-papiers dans un dossier ; même retour que `transferFiles`. */
export const pasteFiles = (dir: string): string | null => {
  const { clipboard, setClipboard } = useFileClipboardStore.getState();
  if (!clipboard) return null;
  if (clipboard.op === 'cut') setClipboard(null);
  return transferFiles(clipboard.paths, dir, clipboard.op === 'cut' ? 'move' : 'copy');
};

/** Renomme un élément ; retourne son nouveau chemin. Lève une `FsError`. */
export const renameEntry = (path: string, newName: string): string => {
  const fs = useFsStore.getState();
  fs.rename(path, newName);
  const renamed = childPath(getParentPath(path) ?? path, newName);
  useUndoStore.getState().push('rename', () => fs.rename(renamed, getBaseName(path)));
  return renamed;
};

/** Vide la Corbeille, avec son bruit de papier froissé. */
export const emptyRecycleBin = (): void => {
  useFsStore.getState().emptyTrash();
  playSound('recycle');
};
