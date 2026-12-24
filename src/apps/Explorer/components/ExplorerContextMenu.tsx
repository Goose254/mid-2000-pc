import React from 'react';
import { useTranslation } from 'react-i18next';

import { useAppsStore } from '@/common/stores/appsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';

import { FileMenuItems } from '@/components/organisms/FileMenu/FileMenuItems';
import type { ExplorerItem } from '../items';
import type { ExplorerLaunchArgs } from '../locations';
import { canCustomize, folderLocation } from '../model';
import { canShare } from '@/components/organisms/PropertiesDialog/sharing';
import { useExplorer } from '../useExplorer';
import { canRename } from '../items';
import { ArchiveItem } from './ArchiveItem';
import { ArrangeMenu, DriveItems, NewMenu, SendToMenu, ViewModeItems } from './menus';

/** Élément de la Corbeille : on le restaure, on ne l'ouvre pas. */
const TrashItemMenu: React.FC<{ item: ExplorerItem }> = ({ item }) => {
  const { t } = useTranslation('Explorer');
  const { t: tTrash } = useTranslation('common', { keyPrefix: 'explorer.recycleBin' });
  const { restoreFromTrash, deleteSelection, setDialog } = useExplorer();
  return (
    <>
      <MenuItem label={tTrash('restore')} primary onClick={() => restoreFromTrash('selection')} />
      <MenuSeparator />
      <MenuItem label={t('menu.edit.cut')} disabled />
      <MenuSeparator />
      <MenuItem label={t('menu.file.delete')} onClick={() => deleteSelection()} />
      <MenuSeparator />
      <MenuItem label={t('menu.file.properties')} onClick={() => setDialog({ kind: 'properties', item })} />
    </>
  );
};

const launchSearch = (folder: string) =>
  void useAppsStore.getState().launchApp('explorer.exe', { location: { kind: 'search', folder } } satisfies ExplorerLaunchArgs);

const ItemMenu: React.FC<{ item: ExplorerItem }> = ({ item }) => {
  const { t } = useTranslation('Explorer');
  const { state, openSelection, navigate, setClipboard, createShortcutHere, deleteSelection, prepareDrive, beginRename, setDialog } =
    useExplorer();
  if (item.kind === 'applet') {
    return (
      <>
        <MenuItem label={t('menu.file.open')} primary onClick={openSelection} />
        {item.commands && <MenuSeparator />}
        {item.commands?.map(({ label, onClick }) => <MenuItem key={label} label={label} disabled={!onClick} onClick={onClick} />)}
      </>
    );
  }

  const { navigateTo } = item;
  const isSharable = item.kind !== 'file' && navigateTo?.kind === 'folder' && canShare(navigateTo.path);
  const isResult = state.location.kind === 'search';
  const isDrive = item.kind === 'drive';
  const args: ExplorerLaunchArgs = { location: navigateTo ?? undefined, showTree: true };

  return (
    <>
      <MenuItem label={t('menu.file.open')} primary onClick={navigateTo ? () => navigate(navigateTo) : item.drive ? () => item.drive && prepareDrive(item.drive) : openSelection} />
      {item.kind !== 'file' && (
        <>
          <MenuItem
            label={t('menu.file.explore')}
            disabled={!navigateTo}
            onClick={() => void useAppsStore.getState().launchApp('explorer.exe', args)}
          />
          <MenuItem
            label={t('menu.file.search')}
            disabled={navigateTo?.kind !== 'folder'}
            onClick={() => navigateTo?.kind === 'folder' && launchSearch(navigateTo.path)}
          />
        </>
      )}
      <ArchiveItem item={item} />
      {item.kind === 'file' && item.path && <FileMenuItems path={item.path} />}
      {isResult && item.origin && (
        <MenuItem label={t('menu.file.openContaining')} onClick={() => navigate(folderLocation(item.origin ?? ''))} />
      )}
      {isSharable && <MenuItem label={t('menu.file.share')} onClick={() => setDialog({ kind: 'properties', item, tab: 'sharing' })} />}
      {item.drive ? <DriveItems drive={item.drive} /> : <MenuSeparator />}
      {!isDrive && (
        <>
          <SendToMenu />
          <MenuSeparator />
        </>
      )}
      <MenuItem label={t('menu.edit.cut')} disabled={!item.editable} onClick={() => setClipboard('cut')} />
      <MenuItem label={t('menu.edit.copy')} disabled={isDrive} onClick={() => setClipboard('copy')} />
      <MenuSeparator />
      <MenuItem
        label={t('menu.file.shortcut')}
        disabled={item.path === null}
        onClick={createShortcutHere}
      />
      <MenuItem label={t('menu.file.delete')} disabled={!item.editable} onClick={() => deleteSelection()} />
      <MenuItem label={t('menu.file.rename')} disabled={!canRename(item)} onClick={() => beginRename(item.key)} />
      <MenuSeparator />
      <MenuItem label={t('menu.file.properties')} onClick={() => setDialog({ kind: 'properties', item })} />
    </>
  );
};

const BackgroundMenu: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tTrash } = useTranslation('common', { keyPrefix: 'explorer.recycleBin' });
  const { state, clipboard, currentFolderPath, refresh, paste, pasteShortcut, undoKind, undo, trashCount, emptyTrash, showProperties, setDialog } =
    useExplorer();
  const canPaste = clipboard !== null && currentFolderPath !== null;
  const isCustomizable = currentFolderPath !== null && canCustomize(currentFolderPath);
  const isSharable = currentFolderPath !== null && canShare(currentFolderPath);
  return (
    <>
      <MenuItem label={t('menu.view.label')}>
        <FloatingMenu>
          <ViewModeItems />
        </FloatingMenu>
      </MenuItem>
      <MenuSeparator />
      <ArrangeMenu />
      {isCustomizable && <MenuItem label={t('menu.view.customize')} onClick={() => setDialog({ kind: 'properties', item: null, tab: 'customize' })} />}
      <MenuItem label={t('menu.view.refresh')} onClick={refresh} />
      <MenuSeparator />
      {state.location.kind === 'trash' ? (
        <MenuItem label={tTrash('empty')} disabled={trashCount === 0} onClick={emptyTrash} />
      ) : (
        <>
          <MenuItem label={t('menu.edit.paste')} disabled={!canPaste} onClick={paste} />
          <MenuItem label={t('menu.edit.pasteShortcut')} disabled={!canPaste} onClick={pasteShortcut} />
          {undoKind && <MenuItem label={t(`menu.edit.undoKind.${undoKind}`)} info="Ctrl+Z" onClick={undo} />}
          <MenuSeparator />
          {isSharable && <MenuItem label={t('menu.file.share')} onClick={() => setDialog({ kind: 'properties', item: null, tab: 'sharing' })} />}
          <NewMenu />
        </>
      )}
      <MenuSeparator />
      <MenuItem
        label={t('menu.file.properties')}
        disabled={state.location.kind === 'control' || state.location.kind === 'system' || state.location.kind === 'host'}
        onClick={() => showProperties(null)}
      />
    </>
  );
};

/** Menu contextuel (clic droit) de l'Explorateur, selon la cible. */
export const ExplorerContextMenu: React.FC = () => {
  const { contextMenu, setContextMenu, state } = useExplorer();
  if (!contextMenu) return null;
  const { x, y, target } = contextMenu;
  return (
    <ContextMenu x={x} y={y} onClose={() => setContextMenu(null)}>
      {!target && <BackgroundMenu />}
      {target && (state.location.kind === 'trash' ? <TrashItemMenu item={target} /> : <ItemMenu item={target} />)}
    </ContextMenu>
  );
};
