/**
 * Contexte par-instance de l'Explorateur : agrège l'état de navigation
 * (`useReducer`), la lecture RÉACTIVE du système de fichiers, la sélection, les
 * boîtes de dialogue et le menu contextuel.
 *
 * Toute la logique « métier » de l'Explorateur vit ici ; les composants de vue
 * ne font que consommer ce contexte via `useExplorer()` (défini, avec les types
 * du contexte, dans `useExplorer.ts`).
 */
import i18next from 'i18next';
import React, { useEffect, useMemo, useReducer, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { openPath } from '@/apps/openPath';
import { getBaseName, getParentPath, ROOT_PATH, useFsStore } from '@/common/fs';
import type { FsDirEntry } from '@/common/fs';
import {
  createEntry,
  createShortcuts,
  deleteQuestion,
  emptyRecycleBin,
  fsErrorMessage,
  pasteFiles,
  renameEntry,
  requestDeletion,
  transferFiles,
  NewEntryKind,
} from '@/common/fs/operations';
import { useUndoStore } from '@/common/fs/undoStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { FileClipboard, useFileClipboardStore } from '@/common/stores/fileClipboardStore';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { LanStatus, useLanStatus } from '@/common/stores/networkStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { usePrintersStore } from '@/common/stores/printersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';

import { playSound } from '@/common/sound/playSound';
import { APPLETS } from './controlPanel';
import { appletToItem, driveToItem, entryToItem, ExplorerGroup, ExplorerItem, groupItems, sortItems, trashToItem } from './items';
import {
  COMPUTER,
  CONTROL_PANEL,
  FOLDER_ICONS,
  folderLocation,
  Location,
  locationIcon,
  locationTitle,
  parentLocation,
  SPECIAL_PATHS,
  TRASH,
  VIRTUAL_DRIVES,
} from './model';
import type { ExplorerLaunchArgs } from './locations';
import { searchFiles } from './search';
import { systemItems } from './systemFolders';
import { explorerReducer, initialExplorerState } from './state';
import { isTrashItem, restoreTrashItems, trashItemId } from './trash';
import { ContextMenuState, DialogState, ExplorerContext, ExplorerContextValue, MessageState } from './useExplorer';

/** Dossiers montrés dans le Poste de travail, avant les lecteurs. */
const COMPUTER_FOLDERS = [SPECIAL_PATHS.sharedDocuments, SPECIAL_PATHS.myDocuments];

/** Dossier du Poste de travail : une icône ordinaire, et « Documents de Xavier » plutôt que « Mes documents ». */
const computerFolderItem = (entry: FsDirEntry): ExplorerItem => {
  const item = entryToItem(entry);
  const { users, currentUserId } = useUsersStore.getState();
  const owner = users.find(({ id }) => id === currentUserId)?.name;
  const label = entry.path === SPECIAL_PATHS.myDocuments && owner ? i18next.t('Explorer:userDocuments', { name: owner }) : item.label;
  return { ...item, label, icon: FOLDER_ICONS[32], icons: FOLDER_ICONS };
};

/** Éléments (non triés) d'un emplacement. */
const readItems = (location: Location, showHidden: boolean, lanStatus: LanStatus): ExplorerItem[] => {
  const fs = useFsStore.getState();
  switch (location.kind) {
    case 'computer':
      return [
        ...COMPUTER_FOLDERS.flatMap((path) => fs.stat(path) ?? []).map(computerFolderItem),
        ...VIRTUAL_DRIVES.map(driveToItem),
      ];
    case 'trash':
      return fs.trash.map(trashToItem);
    case 'control':
      // Les catégories ont leur propre vue (`CategoryView`).
      return useFolderOptionsStore.getState().options.classicControlPanel ? APPLETS.map(appletToItem) : [];
    case 'system':
      return systemItems(location.place, lanStatus);
    case 'search':
      return location.query
        ? searchFiles(location.query, showHidden).map((entry) => ({ ...entryToItem(entry), origin: getParentPath(entry.path) ?? '' }))
        : [];
    case 'folder':
      if (!fs.exists(location.path)) return [];
      return fs
        .readDir(location.path)
        .filter((entry) => showHidden || !entry.hidden)
        .map(entryToItem);
  }
};

interface ExplorerProviderProps {
  windowId: string;
  initialLocation: Location;
  initialShowTree: boolean;
  children: React.ReactNode;
}

export const ExplorerProvider: React.FC<ExplorerProviderProps> = ({
  windowId,
  initialLocation,
  initialShowTree,
  children,
}) => {
  const { t, i18n } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const [state, dispatch] = useReducer(explorerReducer, undefined, () =>
    initialExplorerState(initialLocation, initialShowTree)
  );
  const { location, sortKey, sortDir, selection } = state;

  const root = useFsStore((store) => store.root);
  const trash = useFsStore((store) => store.trash);
  const options = useFolderOptionsStore((store) => store.options);
  const clipboard = useFileClipboardStore((store) => store.clipboard);
  const undoKind = useUndoStore((store) => store.entries[store.entries.length - 1]?.kind ?? null);

  const lanStatus = useLanStatus();
  const printers = usePrintersStore((store) => store.settings);

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [message, setMessage] = useState<MessageState | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { groups, items } = useMemo<{ groups: ExplorerGroup[] | null; items: ExplorerItem[] }>(() => {
    // Dépendances de réactivité : `readItems` lit le store lui-même, et les
    // libellés suivent la langue et les options des dossiers.
    void [root, trash, printers, i18n.language];
    const all = readItems(location, options.showHidden, lanStatus);

    if (location.kind === 'computer') {
      const computerGroups = [
        { title: t('group.files'), items: all.filter((item) => item.kind === 'folder'), isSorted: true },
        { title: t('group.hardDisks'), items: all.filter((item) => item.totalBytes !== undefined) },
        { title: t('group.removable'), items: all.filter((item) => item.notReady) },
      ].map(({ title, items: found, isSorted }) => ({ title, items: isSorted ? found : sortItems(found, sortKey, sortDir) }));
      return { groups: computerGroups, items: computerGroups.flatMap((group) => group.items) };
    }
    const sorted = sortItems(all, sortKey, sortDir);
    if (!state.showGroups) return { groups: null, items: sorted };
    const grouped = groupItems(sorted, sortKey);
    return { groups: grouped, items: grouped.flatMap((group) => group.items) };
  }, [location, root, trash, printers, lanStatus, options, sortKey, sortDir, state.showGroups, t, i18n.language]);

  const currentFolderPath = location.kind === 'folder' ? location.path : null;
  const selectedItems = useMemo(() => items.filter((item) => selection.includes(item.key)), [items, selection]);
  const selectedPaths = selectedItems.flatMap((item) => (item.editable && item.path ? [item.path] : []));

  // Titre et icône de la fenêtre.
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      title: options.pathInTitleBar && location.kind === 'folder' ? location.path : locationTitle(location),
      icon: <img src={locationIcon(location)} alt="" />,
    });
  }, [windowId, location, options.pathInTitleBar, i18n.language]);

  // Dossier supprimé, renommé ou déplacé ailleurs : on remonte au premier qui existe.
  useEffect(() => {
    if (currentFolderPath === null) return;
    const fs = useFsStore.getState();
    let existing = currentFolderPath;
    while (existing !== ROOT_PATH && !fs.exists(existing)) existing = getParentPath(existing) ?? ROOT_PATH;
    if (existing !== currentFolderPath) dispatch({ type: 'replace', location: folderLocation(existing) });
  }, [root, currentFolderPath]);

  const showError = (title: string, text: string | null) => {
    if (text !== null) setMessage({ title, text, icon: 'error' });
  };

  // --- Navigation ------------------------------------------------------------

  const navigate = (target: Location) => {
    playSound('navigate');
    dispatch({ type: 'navigate', location: target });
  };

  const openFile = (path: string) => {
    const result = openPath(path);
    if (result !== 'opened') showError(getBaseName(path), tCommon(`files.${result}`, { name: getBaseName(path) }));
  };

  const open = (item: ExplorerItem) => {
    if (item.notReady) {
      showError(item.label, t('message.notReady'));
    } else if (item.action === 'folderOptions') {
      setDialog({ kind: 'folderOptions' });
    } else if (item.action) {
      item.action();
    } else if (item.navigateTo) {
      if (options.ownWindow) {
        const args: ExplorerLaunchArgs = { location: item.navigateTo };
        void useAppsStore.getState().launchApp('explorer.exe', args);
      } else {
        navigate(item.navigateTo);
      }
    } else if (item.path) {
      openFile(item.path);
    }
  };

  const navigatePath = (input: string) => {
    const typed = input.trim();
    if (typed === '') return;
    const known = [COMPUTER, TRASH, CONTROL_PANEL, ...Object.values(SPECIAL_PATHS).map(folderLocation)].find(
      (place) => locationTitle(place).toLowerCase() === typed.toLowerCase()
    );
    const stat = known ? null : (() => {
      const fs = useFsStore.getState();
      return fs.exists(typed) ? fs.stat(typed) : null;
    })();

    if (known) navigate(known);
    else if (stat?.type === 'folder') navigate(folderLocation(stat.path));
    else if (stat) openFile(stat.path);
    else if (/^(https?:\/\/|www\.)/i.test(typed)) openPath(typed);
    else showError(tCommon('places.myComputer'), t('message.pathNotFound', { path: typed }));
  };

  // --- Sélection -------------------------------------------------------------

  const clickSelect: ExplorerContextValue['clickSelect'] = (key, event) => {
    if (event.ctrlKey || event.metaKey) {
      const isOn = selection.includes(key);
      dispatch({
        type: 'select',
        keys: isOn ? selection.filter((other) => other !== key) : [...selection, key],
        anchor: key,
      });
      return;
    }
    const keys = items.map((item) => item.key);
    const anchor = state.selectionAnchor === null ? -1 : keys.indexOf(state.selectionAnchor);
    if (event.shiftKey && anchor !== -1) {
      const [first, last] = [anchor, keys.indexOf(key)].sort((a, b) => a - b);
      dispatch({ type: 'select', keys: keys.slice(first, last + 1), anchor: state.selectionAnchor });
      return;
    }
    dispatch({ type: 'select', keys: [key] });
  };

  // --- Opérations ------------------------------------------------------------

  const create = (kind: NewEntryKind) => {
    if (!currentFolderPath) return;
    try {
      dispatch({ type: 'beginRename', key: createEntry(currentFolderPath, kind) });
    } catch (error) {
      showError(tCommon('files.createErrorTitle'), fsErrorMessage(error));
    }
  };

  const beginRename = (key: string) => {
    // F2 arrive ici quel que soit l'élément : lecteurs, Corbeille et dossiers
    // système n'ont pas de nom modifiable.
    if (items.some((item) => item.key === key && item.editable)) dispatch({ type: 'beginRename', key });
  };

  const commitRename = (key: string, input: string) => {
    dispatch({ type: 'endRename' });
    const item = items.find((candidate) => candidate.key === key);
    const typed = input.trim();
    if (!item?.path || typed === '' || typed === item.label) return;
    // L'extension masquée n'est pas perdue.
    const newName = typed + item.name.slice(item.label.length);
    try {
      dispatch({ type: 'select', keys: [renameEntry(item.path, newName)] });
    } catch (error) {
      showError(tCommon('files.renameErrorTitle'), `${newName} : ${fsErrorMessage(error)}`);
    }
  };

  const clearSelection = () => dispatch({ type: 'select', keys: [] });

  const confirmPermanentDeletion = (names: string[], onConfirm: () => void) =>
    setMessage({ ...deleteQuestion(names, true), icon: 'warning', onConfirm });

  const deleteSelection = (permanently = false) => {
    const trashIds = selectedItems.flatMap((item) => trashItemId(item) ?? []);
    if (trashIds.length === 0) {
      requestDeletion(selectedPaths, permanently, setMessage, clearSelection);
      return;
    }
    confirmPermanentDeletion(selectedItems.map((item) => item.name), () => {
      useFsStore.getState().deleteFromTrash(trashIds);
      clearSelection();
    });
  };

  const copyablePaths = selectedItems.flatMap((item) => (item.kind !== 'drive' && item.path) || []);

  const setClipboard = (op: FileClipboard['op']) => {
    const paths = op === 'cut' ? selectedPaths : copyablePaths;
    if (paths.length > 0) useFileClipboardStore.getState().setClipboard({ paths, op });
  };

  const pasteError = (error: string | null) => showError(tCommon('files.pasteErrorTitle'), error);

  const sendTo: ExplorerContextValue['sendTo'] = (place) => {
    if (place === 'myDocuments') pasteError(transferFiles(copyablePaths, SPECIAL_PATHS.myDocuments, 'copy'));
    else pasteError(createShortcuts(copyablePaths, place === 'here' ? currentFolderPath ?? ROOT_PATH : SPECIAL_PATHS.desktop));
  };

  const dropFiles: ExplorerContextValue['dropFiles'] = (paths, target, isCopy) => {
    if (target.kind === 'trash') {
      requestDeletion(paths, false, setMessage, clearSelection);
      return;
    }
    // Lâché dans son propre dossier : rien ne bouge, comme sous Windows.
    pasteError(transferFiles(paths, target.path, isCopy ? 'copy' : 'move'));
  };

  const undo = () => {
    try {
      useUndoStore.getState().undoLast();
    } catch (error) {
      showError(t('menu.edit.undo'), fsErrorMessage(error));
    }
  };

  // --- Corbeille -------------------------------------------------------------

  const restoreFromTrash = (scope: 'selection' | 'all') => {
    const targets = (scope === 'all' ? items : selectedItems).filter(isTrashItem);
    const failures = restoreTrashItems(targets, useFsStore.getState().restore);
    dispatch({ type: 'select', keys: [] });
    if (failures.length === 0) return;
    showError(
      tCommon('explorer.recycleBin.restoreErrorTitle'),
      failures
        .map(({ reason, name }) => tCommon(`explorer.recycleBin.restoreError.${reason}`, { name }))
        .join('\n')
    );
  };

  const emptyTrash = () => {
    const names = trash.map((item) => item.node.name);
    if (names.length > 0) confirmPermanentDeletion(names, emptyRecycleBin);
  };

  const value: ExplorerContextValue = {
    windowId,
    state,
    dispatch,
    options,
    items,
    groups,
    selectedItems,
    currentFolderPath,
    parent: parentLocation(location),
    navigate,
    navigatePath,
    open,
    openSelection: () => selectedItems.forEach(open),
    refresh: () => {
      // Le contenu est toujours à jour : on montre seulement que c'est fait.
      setIsRefreshing(true);
      setTimeout(() => setIsRefreshing(false), 80);
    },
    isRefreshing,
    isSelected: (key) => selection.includes(key),
    clickSelect,
    select: (keys) => dispatch({ type: 'select', keys }),
    create,
    beginRename,
    commitRename,
    cancelRename: () => dispatch({ type: 'endRename' }),
    deleteSelection,
    setClipboard,
    clipboard,
    paste: () => {
      if (currentFolderPath) pasteError(pasteFiles(currentFolderPath));
    },
    pasteShortcut: () => {
      if (currentFolderPath && clipboard) pasteError(createShortcuts(clipboard.paths, currentFolderPath));
    },
    sendTo,
    dropFiles,
    transferSelection: (directory, op) => {
      pasteError(transferFiles(op === 'move' ? selectedPaths : copyablePaths, directory, op));
    },
    undoKind,
    undo,
    trashCount: trash.length,
    restoreFromTrash,
    emptyTrash,
    dialog,
    setDialog,
    showProperties: (item) => {
      if (item === null && location.kind === 'computer') void useAppsStore.getState().launchApp('sysdm.cpl');
      else setDialog({ kind: 'properties', item });
    },
    message,
    setMessage,
    contextMenu,
    setContextMenu,
  };

  return <ExplorerContext.Provider value={value}>{children}</ExplorerContext.Provider>;
};
