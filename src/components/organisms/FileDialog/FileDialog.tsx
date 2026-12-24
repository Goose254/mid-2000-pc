import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRecentDocumentsStore } from '@/common/stores/recentDocumentsStore';
import styles from './FileDialog.module.scss';

import { entryToItem, ExplorerItem } from '@/apps/Explorer/items';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { sharesOf } from '@/apps/Explorer/systemFolders';
import { visibleHosts } from '@/common/network/hosts';
import { COMPUTER_ICONS, drives, folderDisplayName, folderIcon, MYDOCS_ICONS } from '@/apps/Explorer/model';
import { childPath, extensionOf, getBaseName, getParentPath, isNetworkPath, isRoot, isValidName, normalizePath, ROOT_PATH, rootOf, useFsStore } from '@/common/fs';
import { createEntry, fsErrorMessage } from '@/common/fs/operations';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuBarContext } from '@/components/molecules/PopupMenu/menuBarContext';
import { MenuButton } from '@/components/molecules/PopupMenu/MenuButton';
import { Select } from '@/components/atoms/Select/Select';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

import BackIcon from '@/assets/explorer-icons/back.png';
import ViewsIcon from '@/assets/explorer-icons/views.png';
import CreateFolderIcon from '@/assets/icons/task-new-folder.png';
import DesktopIcon from '@/assets/icons/desktop-place.svg';
import NetworkIcon from '@/assets/icons/network-places.svg';
import RecentIcon from '@/assets/icons/recent-documents.svg';
import FolderIcon from '@/assets/icons/folder.svg';
import UpIcon from '@/assets/explorer-icons/up.png';

export interface FileFilter {
  label: string;
  /** Extensions affichées, sans le point ; toutes si absent. */
  extensions?: string[];
}

interface FileDialogProps {
  windowId: string;
  mode: 'open' | 'save';
  /** Ouverte par un bouton « Parcourir... », dont elle porte le nom. */
  isBrowse?: boolean;
  /** Fichier proposé au départ (mode `save`). */
  initialName?: string;
  initialDirectory?: string;
  filters: FileFilter[];
  initialFilter?: number;
  /** Ligne « Codage » des documents texte. */
  hasEncoding?: boolean;
  /** Chemin choisi ; en mode `save`, l'écrasement est déjà confirmé. */
  onSelect: (path: string) => void;
  onClose: () => void;
}

/** Lieux qui ne sont pas des dossiers du disque. */
const RECENT = 'recent:';
const COMPUTER = 'computer:';
const NETWORK = 'network:';
const isPlace = (directory: string): boolean => directory.endsWith(':') && directory.length > 2;

/** Dossier parent, tel quel s'il n'existe pas : la racine n'en a pas. */
const parentOf = (path: string): string => getParentPath(path) ?? path;

/** « Ouvrir » et « Enregistrer sous », sur le disque virtuel. */
export const FileDialog: React.FC<FileDialogProps> = ({
  windowId,
  mode,
  isBrowse = false,
  initialName = '',
  initialDirectory = SPECIAL_PATHS.myDocuments,
  filters,
  initialFilter = 0,
  hasEncoding = false,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation('common', { keyPrefix: 'fileDialog' });
  const { t: tCommon } = useTranslation();
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const root = useFsStore((state) => state.root);
  const [directory, setDirectory] = useState(() =>
    useFsStore.getState().exists(initialDirectory) ? normalizePath(initialDirectory) : ROOT_PATH
  );
  /** Lieux quittés, pour le bouton « Précédent ». */
  const [visited, setVisited] = useState<string[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [hasLargeIcons, setHasLargeIcons] = useState(false);
  const recentPaths = useRecentDocumentsStore((state) => state.paths);
  const [name, setName] = useState(initialName);
  /** Élément choisi dans la liste. */
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [filterIndex, setFilterIndex] = useState(initialFilter);
  const [question, setQuestion] = useState<{ text: string; onConfirm?: () => void } | null>(null);

  const filter = filters[filterIndex];
  const choose = (path: string) => {
    useRecentDocumentsStore.getState().add(normalizePath(path));
    onSelect(normalizePath(path));
  };
  const title = t(isBrowse ? 'browseTitle' : mode === 'open' ? 'openTitle' : 'saveTitle');

  /** Racines des lecteurs prêts ; elles changent avec les disques insérés. */
  const roots = useMemo(() => {
    void root;
    return drives().flatMap(({ location }) => (location?.kind === 'folder' ? [location.path] : []));
  }, [root]);

  /** Dossiers partagés des Favoris réseau. */
  const shares = useMemo(() => {
    void root;
    return visibleHosts().flatMap((host) => sharesOf(host).map((share) => `\\\\${host.name}\\${share}`));
  }, [root]);

  const items = useMemo(() => {
    void root; // relit le dossier quand le disque change
    const fs = useFsStore.getState();
    const stat = (path: string) => {
      const entry = fs.exists(path) ? fs.stat(path) : null;
      return entry ? [entry] : [];
    };
    const entries =
      directory === RECENT ? recentPaths.flatMap(stat)
      : directory === COMPUTER ? roots.flatMap(stat)
      : directory === NETWORK ? shares.flatMap(stat)
      : !fs.exists(directory) ? []
      : fs.readDir(directory);
    return entries
      .filter((entry) => entry.type === 'folder' || (filter.extensions?.includes(extensionOf(entry.name)) ?? true))
      .map(entryToItem);
  }, [root, roots, shares, directory, filter, recentPaths]);

  // « Regarder dans » : les grands lieux, et les dossiers qui mènent à celui affiché.
  const places = useMemo(() => {
    const chain: string[] = [];
    if (!isPlace(directory)) for (let path = directory; !isRoot(path); path = parentOf(path)) chain.unshift(path);
    const [desktop, documents] = [SPECIAL_PATHS.desktop, SPECIAL_PATHS.myDocuments];
    const start = [documents, desktop].find((path) => chain.includes(path));
    const below = (path: string, depth: number) =>
      start === path ? chain.slice(chain.indexOf(path) + 1).map((folder, index) => ({ path: folder, depth: depth + index })) : [];
    return [
      { path: RECENT, depth: 0 },
      { path: desktop, depth: 0 },
      ...below(desktop, 1),
      { path: documents, depth: 1 },
      ...below(documents, 2),
      { path: COMPUTER, depth: 1 },
      ...roots.flatMap((drive) => [
        { path: drive, depth: 2 },
        ...(start || isPlace(directory) || rootOf(directory) !== drive ? [] : chain.map((path, index) => ({ path, depth: index + 3 }))),
      ]),
      { path: NETWORK, depth: 1 },
      ...shares.flatMap((share) => (isPlace(directory) || rootOf(directory).toLowerCase() !== share.toLowerCase() ? [] : [{ path: share, depth: 2 }, ...chain.map((path, index) => ({ path, depth: index + 3 }))])),
    ];
  }, [directory, roots, shares]);
  const placeName = (path: string): string =>
    path === RECENT ? t('recent') : path === NETWORK ? t('network') : path === COMPUTER ? tCommon('places.myComputer') : folderDisplayName(path);
  const placeIcon = (path: string): string =>
    path === RECENT ? RecentIcon
    : path === NETWORK ? NetworkIcon
    : path === COMPUTER ? COMPUTER_ICONS[16]
    : path === SPECIAL_PATHS.desktop ? DesktopIcon
    : path === SPECIAL_PATHS.myDocuments ? MYDOCS_ICONS[16]
    : isRoot(path) ? folderIcon(path)
    : FolderIcon;

  const goTo = (path: string) => {
    setDirectory(path);
    setSelectedKey(null);
    if (mode === 'open') setName('');
  };
  const openFolder = (path: string) => {
    setVisited([...visited, directory]);
    setDirectory(isPlace(path) ? path : normalizePath(path));
    setSelectedKey(null);
    if (mode === 'open') setName('');
  };

  /** Un nom écrit à la main, s'il est dans la liste, y est choisi ; sinon plus rien ne l'est. */
  const isSelected = (item: ExplorerItem) => (selectedKey === null ? item.kind === 'file' && item.name === name : keyOf(item) === selectedKey);
  const typeName = (typed: string) => {
    setName(typed);
    setSelectedKey(null);
  };

  const confirmName = (typed: string) => {
    const input = typed.trim();
    if (input === '') return;

    const fs = useFsStore.getState();
    // Un chemin complet est accepté comme un simple nom.
    const isPath = /^[a-z]:|^\\/i.test(input);
    // Hors d'un dossier, un simple nom vaut pour Mes documents.
    const base = isPlace(directory) ? SPECIAL_PATHS.myDocuments : directory;
    let target = isPath ? input : childPath(base, input);
    if (input === '..' || fs.exists(target)) {
      if (input === '..') target = parentOf(base);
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

  const confirm = () => {
    // Un dossier choisi s'ouvre, quel que soit le nom déjà écrit.
    const folder = items.find((item) => item.kind === 'folder' && keyOf(item) === selectedKey);
    if (folder?.path) openFolder(folder.path);
    else confirmName(name);
  };

  const activate = (item: ExplorerItem) => {
    if (item.kind === 'folder' && item.path) openFolder(item.path);
    else if (directory === RECENT && item.path && mode === 'open') choose(item.path);
    else confirmName(item.name);
  };

  const createFolder = () => {
    try {
      openFolder(createEntry(directory, 'folder'));
    } catch (error) {
      setQuestion({ text: fsErrorMessage(error) });
    }
  };

  const shortcuts = [
    { path: RECENT, icon: RecentIcon },
    { path: SPECIAL_PATHS.desktop, icon: DesktopIcon },
    { path: SPECIAL_PATHS.myDocuments, icon: MYDOCS_ICONS[32] },
    { path: COMPUTER, icon: COMPUTER_ICONS[32] },
    { path: NETWORK, icon: NetworkIcon },
  ];
  const parent = isPlace(directory) ? null : isRoot(directory) ? (isNetworkPath(directory) ? NETWORK : COMPUTER) : parentOf(directory);

  return (
    <>
      <Dialog hasHelp windowId={windowId} title={title} onClose={onClose} onEnter={() => confirm()}>
        <div className={`${styles.fileDialog} ${hasEncoding ? styles.withEncoding : ''}`}>
          <label className={styles.lookIn}>
            <span>{t(mode === 'open' ? 'lookIn' : 'saveIn')}</span>
            <Select value={directory} onChange={(event) => openFolder(event.target.value)}>
              {places.map(({ path, depth }) => (
                <option key={path} value={path} data-icon={placeIcon(path)} data-depth={depth}>
                  {placeName(path)}
                </option>
              ))}
            </Select>
          </label>
          <MenuBarContext.Provider value={{ openMenuId, setOpenMenuId }}>
          <div className={styles.tools}>
            <button
              type="button"
              title={t('back')}
              aria-label={t('back')}
              disabled={visited.length === 0}
              onClick={() => {
                goTo(visited[visited.length - 1]);
                setVisited(visited.slice(0, -1));
              }}
            >
              <img src={BackIcon} alt="" />
            </button>
            <button type="button" title={t('up')} aria-label={t('up')} disabled={parent === null} onClick={() => parent && openFolder(parent)}>
              <img src={UpIcon} alt="" />
            </button>
            <button type="button" title={t('newFolder')} aria-label={t('newFolder')} disabled={isPlace(directory)} onClick={createFolder}>
              <img src={CreateFolderIcon} alt="" />
            </button>
            <MenuButton
              title={t('views')}
              aria-label={t('views')}
              openClassName={styles.open}
              face={
                <>
                  <img src={ViewsIcon} alt="" />
                  <i />
                </>
              }
              menu={
                <FloatingMenu>
                  <MenuItem label={t('icons')} mark={hasLargeIcons && 'bullet'} onClick={() => setHasLargeIcons(true)} />
                  <MenuItem label={t('list')} mark={!hasLargeIcons && 'bullet'} onClick={() => setHasLargeIcons(false)} />
                </FloatingMenu>
              }
            />
          </div>
          </MenuBarContext.Provider>

          <div className={styles.places}>
            {shortcuts.map((place) => (
              <button
                key={place.path}
                type="button"
                className={directory === place.path ? styles.current : ''}
                onClick={() => openFolder(place.path)}
              >
                <img src={place.icon} alt="" />
                <span>{placeName(place.path)}</span>
              </button>
            ))}
          </div>

          <div className={`${styles.list} ${hasLargeIcons ? styles.icons : ''}`} role="listbox" aria-label={title}>
            {items.map((item) => (
              <button
                key={keyOf(item)}
                type="button"
                role="option"
                aria-selected={isSelected(item)}
                className={isSelected(item) ? styles.selected : ''}
                onClick={(event) => {
                  setSelectedKey(keyOf(item));
                  if (item.kind === 'file') setName(item.name);
                  // Au clavier ou au doigt, un dossier s'ouvre du premier coup.
                  const isTouch = (event.nativeEvent as PointerEvent).pointerType === 'touch';
                  if (item.kind === 'folder' && (event.detail === 0 || isTouch)) activate(item);
                }}
                onDoubleClick={() => activate(item)}
              >
                <img src={hasLargeIcons ? item.icons[32] : item.kind === 'folder' && item.icons[16] === item.icons[48] ? FolderIcon : item.icons[16]} alt="" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <label className={`${styles.field} ${styles.name}`}>
            <span>{t('fileName')}</span>
            <Input value={name} data-autofocus="" onFocus={(event) => event.target.select()} onChange={(event) => typeName(event.target.value)} />
          </label>
          <Button className={styles.confirm} onClick={() => confirm()}>{t(mode === 'open' ? 'open' : 'save')}</Button>
          <label className={`${styles.field} ${styles.type}`}>
            <span>{t(mode === 'open' ? 'filesOfType' : 'saveAsType')}</span>
            <Select value={filterIndex} onChange={(event) => setFilterIndex(Number(event.target.value))}>
              {filters.map((option, index) => (
                <option key={option.label} value={index}>
                  {option.label}
                </option>
              ))}
            </Select>
          </label>
          <Button className={styles.cancel} onClick={onClose}>
            {tDialog('cancel')}
          </Button>
          {hasEncoding && (
            <label className={`${styles.field} ${styles.encoding}`}>
              <span>{t('encoding')}</span>
              <Select>
                {['ANSI', 'Unicode', 'Unicode big endian', 'UTF-8'].map((encoding) => (
                  <option key={encoding}>{encoding}</option>
                ))}
              </Select>
            </label>
          )}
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

const keyOf = (item: ExplorerItem): string => item.path ?? item.key;

/** Nom de fichier d'un chemin, même invalide. */
function getName(path: string): string {
  try {
    return getBaseName(path);
  } catch {
    return '';
  }
}
