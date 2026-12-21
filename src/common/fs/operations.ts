/**
 * Opérations de fichiers communes au bureau, à l'Explorateur et aux boîtes
 * « Ouvrir » / « Enregistrer sous ». Les textes viennent du catalogue `common`.
 */
import i18n from 'i18next';
import { useFileClipboardStore } from '../stores/fileClipboardStore';
import { FsError } from './errors';
import { useFsStore } from './fsStore';
import { childPath, getBaseName, getParentPath } from './paths';

/** Premier nom libre dans `dir` parmi ceux que propose `candidate(1)`, `candidate(2)`... */
const firstFreeName = (dir: string, candidate: (attempt: number) => string): string => {
  const fs = useFsStore.getState();
  let attempt = 1;
  while (fs.exists(childPath(dir, candidate(attempt)))) attempt += 1;
  return candidate(attempt);
};

/** Crée un élément au nom libre (« Nouveau dossier (2) ») et retourne son chemin. */
export const createEntry = (dir: string, kind: 'folder' | 'text'): string => {
  const base = i18n.t(kind === 'folder' ? 'common:files.newFolder' : 'common:files.newTextDocument');
  const extension = kind === 'folder' ? '' : '.txt';
  const name = firstFreeName(dir, (n) => (n === 1 ? `${base}${extension}` : `${base} (${n})${extension}`));
  const path = childPath(dir, name);

  const fs = useFsStore.getState();
  if (kind === 'folder') fs.mkdir(path);
  else fs.writeFile(path, '');
  return path;
};

/** Message lisible pour une erreur du système de fichiers. */
export const fsErrorMessage = (error: unknown): string => {
  const known = ['EEXIST', 'EINVAL', 'EPERM', 'ENOENT'];
  const code = error instanceof FsError && known.includes(error.code) ? error.code : 'unknown';
  return i18n.t(`common:files.error.${code}`);
};

/** Question posée avant d'envoyer des éléments à la Corbeille. */
export const trashQuestion = (names: string[]): { title: string; text: string } =>
  names.length === 1
    ? { title: i18n.t('common:files.trashTitle'), text: i18n.t('common:files.trashOne', { name: names[0] }) }
    : { title: i18n.t('common:files.trashManyTitle'), text: i18n.t('common:files.trashMany', { total: names.length }) };

/**
 * Colle le presse-papiers dans un dossier. Coller sur place une copie en fait
 * une « Copie de... » ; y recoller un élément coupé ne change rien. Retourne un
 * message d'erreur, ou `null` si tout a été collé.
 */
export const pasteFiles = (dir: string): string | null => {
  const { clipboard, setClipboard } = useFileClipboardStore.getState();
  if (!clipboard) return null;

  const fs = useFsStore.getState();
  const errors: string[] = [];
  for (const source of clipboard.paths) {
    const name = getBaseName(source);
    try {
      if (clipboard.op === 'cut') {
        fs.move(source, dir);
      } else if (fs.exists(childPath(dir, name))) {
        const copyName = firstFreeName(dir, (n) =>
          n === 1 ? i18n.t('common:files.copyOf', { name }) : i18n.t('common:files.copyNumberOf', { name, number: n })
        );
        fs.copy(source, dir, copyName);
      } else {
        fs.copy(source, dir);
      }
    } catch (error) {
      errors.push(`${name} : ${fsErrorMessage(error)}`);
    }
  }
  if (clipboard.op === 'cut') setClipboard(null);
  return errors.length > 0 ? errors.join('\n') : null;
};

/** Renomme un élément ; retourne son nouveau chemin. Lève une `FsError`. */
export const renameEntry = (path: string, newName: string): string => {
  useFsStore.getState().rename(path, newName);
  return childPath(getParentPath(path) ?? path, newName);
};
