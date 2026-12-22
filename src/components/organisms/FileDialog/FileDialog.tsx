import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRecentDocumentsStore } from '@/common/stores/recentDocumentsStore';
import styles from './FileDialog.module.scss';

import { entryToItem, ExplorerItem } from '@/apps/Explorer/items';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { COMPUTER_ICONS, folderDisplayName, MYDOCS_ICONS } from '@/apps/Explorer/model';
import { childPath, extensionOf, getBaseName, getParentPath, isValidName, normalizePath, ROOT_PATH, useFsStore } from '@/common/fs';
import { createEntry, fsErrorMessage } from '@/common/fs/operations';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

import DesktopIcon from '@/assets/windows-icons/desk.cpl_14_40-6.png';
import FolderIcon from '@/assets/windows-icons/folder-32.png';
import NewFolderIcon from '@/assets/windows-icons/folder-16.png';
import UpIcon from '@/assets/explorer-icons/up.png';

export interface FileFilter {
  label: string;
  /** Extensions affichées, sans le point ; toutes si absent. */
  extensions?: string[];
}

interface FileDialogProps {
  windowId: string;
  mode: 'open' | 'save';
  /** Fichier proposé au départ (mode `save`). */
  initialName?: string;
  initialDirectory?: string;
  filters: FileFilter[];
  initialFilter?: number;
  /** Chemin choisi ; en mode `save`, l'écrasement est déjà confirmé. */
  onSelect: (path: string) => void;
  onClose: () => void;
}

/** Dossier parent, tel quel s'il n'existe pas : la racine n'en a pas. */
const parentOf = (path: string): string => getParentPath(path) ?? path;

/** « Ouvrir » et « Enregistrer sous », sur le disque virtuel. */
export const FileDialog: React.FC<FileDialogProps> = ({
  windowId,
  mode,
  initialName = '',
  initialDirectory = SPECIAL_PATHS.myDocuments,
  filters,
  initialFilter = 0,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation('common', { keyPrefix: 'fileDialog' });
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const root = useFsStore((state) => state.root);
  const [directory, setDirectory] = useState(() =>
    useFsStore.getState().exists(initialDirectory) ? normalizePath(initialDirectory) : ROOT_PATH
  );
  const [name, setName] = useState(initialName);
  const [filterIndex, setFilterIndex] = useState(initialFilter);
  const [question, setQuestion] = useState<{ text: string; onConfirm?: () => void } | null>(null);

  const filter = filters[filterIndex];
  const choose = (path: string) => {
    useRecentDocumentsStore.getState().add(normalizePath(path));
    onSelect(normalizePath(path));
  };
  const title = t(mode === 'open' ? 'openTitle' : 'saveTitle');

  const items = useMemo(() => {
    void root; // relit le dossier quand le disque change
    const fs = useFsStore.getState();
    const entries = fs.exists(directory) ? fs.readDir(directory) : [];
    return entries
      .filter((entry) => entry.type === 'folder' || (filter.extensions?.includes(extensionOf(entry.name)) ?? true))
      .map(entryToItem);
  }, [root, directory, filter]);

  // Dossiers du chemin courant, de C: au dossier affiché.
  const ancestors = useMemo(() => {
    const path: string[] = [directory];
    while (path[0] !== ROOT_PATH) path.unshift(parentOf(path[0]));
    return path;
  }, [directory]);

  const openFolder = (path: string) => {
    setDirectory(normalizePath(path));
    if (mode === 'open') setName('');
  };

  const confirm = (typed = name) => {
    const input = typed.trim();
    if (input === '') return;

    const fs = useFsStore.getState();
    // Un chemin complet est accepté comme un simple nom.
    const isPath = /^[a-z]:|^\\/i.test(input);
    let target = isPath ? input : childPath(directory, input);
    if (input === '..' || fs.exists(target)) {
      if (input === '..') target = parentOf(directory);
      if (fs.stat(target)?.type === 'folder') {
        openFolder(target);
        setName('');
        return;
      }
    }

    if (mode === 'open') {
      const withExtension = `${target}.${filter.extensions?.[0] ?? ''}`;
      if (!fs.exists(target) && fs.exists(withExtension)) target = withExtension;
      if (fs.exists(target)) choose(target);
      else setQuestion({ text: t('notFound', { name: input }) });
      return;
    }

    const extension = filter.extensions?.[0];
    if (extension && extensionOf(getName(target)) === '') target = `${target}.${extension}`;
    if (!isValidName(getName(target))) {
      setQuestion({ text: t('invalidName', { name: input }) });
    } else if (!fs.exists(parentOf(target))) {
      setQuestion({ text: t('missingFolder', { name: input }) });
    } else if (fs.exists(target)) {
      setQuestion({ text: t('overwrite', { path: target }), onConfirm: () => choose(target) });
    } else {
      choose(target);
    }
  };

  const activate = (item: ExplorerItem) => {
    if (item.kind === 'folder' && item.path) openFolder(item.path);
    else confirm(item.name);
  };

  const createFolder = () => {
    try {
      openFolder(createEntry(directory, 'folder'));
    } catch (error) {
      setQuestion({ text: fsErrorMessage(error) });
    }
  };

  const places = [
    { path: SPECIAL_PATHS.desktop, icon: DesktopIcon },
    { path: SPECIAL_PATHS.myDocuments, icon: MYDOCS_ICONS[32] },
    { path: ROOT_PATH, icon: COMPUTER_ICONS[32] },
  ].filter((place) => useFsStore.getState().exists(place.path));

  return (
    <>
      <Dialog hasHelp windowId={windowId} title={title} onClose={onClose} onEnter={() => confirm()}>
        <div className={styles.fileDialog}>
          <label className={styles.lookIn}>
            <span>{t(mode === 'open' ? 'lookIn' : 'saveIn')}</span>
            <Select value={directory} onChange={(event) => openFolder(event.target.value)}>
              {ancestors.map((path, depth) => (
                <option key={path} value={path}>
                  {'\u00a0\u00a0'.repeat(depth) + folderDisplayName(path)}
                </option>
              ))}
            </Select>
          </label>
          <div className={styles.tools}>
            <button
              type="button"
              title={t('up')}
              aria-label={t('up')}
              disabled={directory === ROOT_PATH}
              onClick={() => openFolder(parentOf(directory))}
            >
              <img src={UpIcon} alt="" />
            </button>
            <button type="button" title={t('newFolder')} aria-label={t('newFolder')} onClick={createFolder}>
              <img src={NewFolderIcon} alt="" />
            </button>
          </div>

          <div className={styles.places}>
            {places.map((place) => (
              <button
                key={place.path}
                type="button"
                className={directory === place.path ? styles.current : ''}
                onClick={() => openFolder(place.path)}
              >
                <img src={place.icon} alt="" />
                {folderDisplayName(place.path)}
              </button>
            ))}
          </div>

          <div className={styles.list} role="listbox" aria-label={title}>
            {items.map((item) => (
              <button
                key={item.key}
                type="button"
                role="option"
                aria-selected={item.name === name}
                className={item.name === name ? styles.selected : ''}
                onClick={(event) => {
                  if (item.kind === 'file') setName(item.name);
                  // Au clavier ou au doigt, un dossier s'ouvre du premier coup.
                  const isTouch = (event.nativeEvent as PointerEvent).pointerType === 'touch';
                  if (item.kind === 'folder' && (event.detail === 0 || isTouch)) activate(item);
                }}
                onDoubleClick={() => activate(item)}
              >
                <img src={item.kind === 'folder' && item.icons[16] === item.icons[48] ? FolderIcon : item.icons[16]} alt="" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <label className={styles.field}>
            <span>{t('fileName')}</span>
            <Input value={name} data-autofocus="" onFocus={(event) => event.target.select()} onChange={(event) => setName(event.target.value)} />
          </label>
          <Button onClick={() => confirm()}>{t(mode === 'open' ? 'open' : 'save')}</Button>
          <label className={styles.field}>
            <span>{t(mode === 'open' ? 'filesOfType' : 'saveAsType')}</span>
            <Select value={filterIndex} onChange={(event) => setFilterIndex(Number(event.target.value))}>
              {filters.map((option, index) => (
                <option key={option.label} value={index}>
                  {option.label}
                </option>
              ))}
            </Select>
          </label>
          <Button onClick={onClose}>{tDialog('cancel')}</Button>
        </div>
      </Dialog>

      {question && (
        <MessageBox
          windowId={windowId}
          title={title}
          icon="warning"
          message={question.text}
          confirmLabel={tDialog(question.onConfirm ? 'yes' : 'ok')}
          onConfirm={() => {
            setQuestion(null);
            question.onConfirm?.();
          }}
          cancelLabel={question.onConfirm && tDialog('no')}
          onCancel={() => setQuestion(null)}
        />
      )}
    </>
  );
};

/** Nom de fichier d'un chemin, même invalide. */
function getName(path: string): string {
  try {
    return getBaseName(path);
  } catch {
    return '';
  }
}
