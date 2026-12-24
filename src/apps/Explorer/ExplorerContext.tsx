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
import { FsError, getBaseName, getParentPath, isNetworkPath, isRecordable, useFsStore } from '@/common/fs';
import { findHost, sharesFiles } from '@/common/network/hosts';
import type { FsDirEntry } from '@/common/fs';
import {
  createEntry,
  createShortcuts,
  deleteQuestion,
  emptyRecycleBin,
  fsErrorMessage,
  renameEntry,
  requestDeletion,
  NewEntryKind,
} from '@/common/fs/operations';
import { useUndoStore } from '@/common/fs/undoStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { FileClipboard, useFileClipboardStore } from '@/common/stores/fileClipboardStore';
import { startTransfer } from '@/common/stores/fileJobsStore';
import { useHistoryButtons } from '@/common/utils/useHistoryButtons';
import { askMedium, openFormat } from '@/apps/Drives/actions';
import { playDrive } from '@/apps/Drives/autoPlay';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { LanStatus, useLanStatus } from '@/common/stores/networkStore';
import { useUsersStore } from '@/common/stores/usersStore';
import { usePrintersStore } from '@/common/stores/printersStore';
import { useWindowsStore } from '@/common/stores/windowsStore';

import { playSound } from '@/common/sound/playSound';
import { tried } from '@/common/tips/triedStore';
import { APPLETS } from './controlPanel';
import { appletToItem, driveToItem, entryToItem, ExplorerGroup, canRename, ExplorerItem, groupItems, sortItems, trashToItem } from './items';
import {
  COMPUTER,
  CONTROL_PANEL,
  driveAt,
  driveLabel,
  drives,
  FOLDER_ICONS,
  folderLocation,
  isDriveRoot,
  letterOf,
  Location,
  locationIcon,
  locationTitle,
  NETWORK_PLACES,
  parentLocation,
  SPECIAL_PATHS,
  TRASH,
  VirtualDrive,
} from './model';
import type { ExplorerLaunchArgs } from './locations';
import { searchFiles } from './search';
import { hostItems, systemItems } from './systemFolders';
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
        ...drives().map(driveToItem),
      ];
    case 'trash':
      return fs.trash.map(trashToItem);
    case 'control':
      // Les catégories ont leur propre vue (`CategoryView`).
      return useFolderOptionsStore.getState().options.classicControlPanel ? APPLETS.map(appletToItem) : [];
    case 'system':
      return systemItems(location.place, lanStatus);
    case 'host':
      return hostItems(location.name);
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
  useHistoryButtons(windowId, (steps) => {
    dispatch({ type: 'travel', steps });
    tried('boutons-lateraux-souris');
  });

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
        { title: t('group.hardDisks'), items: all.filter((item) => item.drive?.group === 'hdd') },
        { title: t('group.removable'), items: all.filter((item) => item.drive?.group === 'removable') },
        { title: t('group.network'), items: all.filter((item) => item.drive?.group === 'network') },
      ].map(({ title, items: found, isSorted }) => ({ title, items: isSorted ? found : sortItems(found, sortKey, sortDir) }));
      return { groups: computerGroups, items: computerGroups.flatMap((group) => group.items) };
    }
    const sorted = sortItems(all, sortKey, sortDir);
    // Un CD inscriptible sépare ce qui attend d'être gravé de ce qui l'est déjà.
    if (location.kind === 'folder' && isDriveRoot(location.path)) {
      const medium = driveAt(location.path)?.medium;
      if (medium && isRecordable(medium) && all.some((item) => item.isPending)) {
        const discGroups = [
          { title: t('group.pending'), items: sorted.filter((item) => item.isPending) },
          { title: t('group.burned'), items: sorted.filter((item) => !item.isPending) },
        ];
        return { groups: discGroups, items: discGroups.flatMap((group) => group.items) };
      }
    }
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
    let existing: string | null = currentFolderPath;
    while (existing !== null && !fs.exists(existing)) existing = getParentPath(existing);
    if (existing === currentFolderPath) return;
    // L'autre ordinateur ne répond plus : la fenêtre reste où elle en était, avec un message.
    const isAway = existing === null && (isNetworkPath(currentFolderPath) || driveAt(currentFolderPath)?.target !== undefined);
    if (isAway) setMessage({ title: locationTitle(folderLocation(currentFolderPath)), text: t('network.notAccessible', { path: currentFolderPath }), icon: 'error' });
    // Disque retiré : il ne reste que le Poste de travail.
    dispatch({ type: 'replace', location: existing !== null ? folderLocation(existing) : isAway ? NETWORK_PLACES : COMPUTER });
  }, [root, currentFolderPath, t]);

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

  /** Lecteur vide : quel disque y mettre ? Disque neuf : on propose de le formater. */
  const prepareDrive = (drive: VirtualDrive) => {
    if (drive.target) {
      showError(driveLabel(drive), t('network.notAccessible', { path: `${drive.id}:\\` }));
      return;
    }
    const letter = letterOf(drive);
    if (!drive.medium) {
      askMedium(letter, true);
      return;
    }
    setMessage({ title: t('message.unformattedTitle'), text: t('message.unformatted', { drive: drive.id }), icon: 'question', onConfirm: () => openFormat(letter) });
  };

  const open = (item: ExplorerItem) => {
    if (item.drive && item.notReady) {
      prepareDrive(item.drive);
    } else if (item.drive?.medium && playDrive(item.drive.medium)) {
      // Le CD s'est lancé : son dossier ne s'ouvre pas.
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

    const host = /^\\\\[^\\]+\\?$/.test(typed) ? findHost(typed.replace(/\\$/, '')) : null;

    if (known) navigate(known);
    else if (host && sharesFiles(host)) navigate({ kind: 'host', name: host.name });
    else if (isNetworkPath(typed) && !stat) showError(typed, t('network.notAccessible', { path: typed }));
    else if (stat?.type === 'folder') navigate(folderLocation(stat.path));
    else if (stat) openFile(stat.path);
    else if (/^(https?:\/\/|www\.)/i.test(typed)) openPath(typed);
    else if (/^[ade]:\\?$/i.test(typed) && driveAt(typed)?.location === null) prepareDrive(driveAt(typed)!);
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
    if (items.some((item) => item.key === key && canRename(item))) dispatch({ type: 'beginRename', key });
  };

  const commitRename = (key: string, input: string) => {
    dispatch({ type: 'endRename' });
    const item = items.find((candidate) => candidate.key === key);
    const typed = input.trim();
    if (item?.drive) {
      try {
        useFsStore.getState().setVolumeLabel(letterOf(item.drive), typed);
      } catch (error) {
        showError(tCommon('files.renameErrorTitle'), error instanceof FsError && error.code === 'EINVAL' ? t('message.badVolume') : fsErrorMessage(error));
      }
      return;
    }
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

  const shortcutPaths = selectedItems.flatMap((item) => item.path ?? []);
  /** Raccourci sur place ; vers un lecteur, il ne peut aller que sur le Bureau. */
  const createShortcutHere = () => pasteError(createShortcuts(shortcutPaths, currentFolderPath ?? SPECIAL_PATHS.desktop));

  const dropFiles: ExplorerContextValue['dropFiles'] = (paths, target, op) => {
    if (target.kind === 'trash') {
      requestDeletion(paths, false, setMessage, clearSelection);
      return;
    }
    // Lâché dans son propre dossier : rien ne bouge, comme sous Windows.
    startTransfer(paths, target.path, op, pasteError);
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
      if (!currentFolderPath || !clipboard) return;
      if (clipboard.op === 'cut') useFileClipboardStore.getState().setClipboard(null);
      startTransfer(clipboard.paths, currentFolderPath, clipboard.op === 'cut' ? 'move' : 'copy', pasteError);
    },
    pasteShortcut: () => {
      if (currentFolderPath && clipboard) pasteError(createShortcuts(clipboard.paths, currentFolderPath));
    },
    copyablePaths,
    createShortcutHere,
    showTransferError: pasteError,
    prepareDrive,
    dropFiles,
    transferSelection: (directory, op) => {
      startTransfer(op === 'move' ? selectedPaths : copyablePaths, directory, op, pasteError);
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
