import React from 'react';
import { useTranslation } from 'react-i18next';

import { urlOfPath } from '@/apps/InternetExplorer/address';
import { FavoriteItems } from '@/apps/InternetExplorer/components/FavoriteItems';
import { addFavorite } from '@/apps/InternetExplorer/favorites';
import { openPath } from '@/apps/openPath';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuBand } from '@/components/molecules/MenuBand/MenuBand';

import { canCustomize, COMPUTER, folderLocation, locationTitle, SPECIAL_PATHS } from '../model';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { mapNetworkDrive, noDriveToUnmap, unmapNetworkDrive } from '@/apps/NetworkDrives/launch';
import { useExplorer } from '../useExplorer';
import { canRename } from '../items';
import { ArchiveItem } from './ArchiveItem';
import { ArrangeMenu, DriveItems, NewMenu, SendToMenu, ViewModeItems } from './menus';

/** Barre de menus de l'Explorateur (6 menus fixes, contenu contextuel). */
export const MenuBar: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tTrash } = useTranslation('common', { keyPrefix: 'explorer.recycleBin' });
  const explorer = useExplorer();
  const { state, dispatch, items, selectedItems, setDialog, setMessage } = explorer;

  const single = selectedItems.length === 1 ? selectedItems[0] : null;
  const isTrash = state.location.kind === 'trash';
  const canCut = selectedItems.some((item) => item.editable);
  const canCopy = selectedItems.some((item) => item.kind !== 'drive' && item.path !== null);
  const canPaste = explorer.clipboard !== null && explorer.currentFolderPath !== null;
  const hasSelection = selectedItems.length > 0;

  return (
    <MenuBand>
      <WindowToolbarMenuButton label={t('menu.file.label')}>
        <FloatingMenu>
          {hasSelection && !isTrash && (
            <>
              <MenuItem label={t('menu.file.open')} primary onClick={explorer.openSelection} />
              {single && <ArchiveItem item={single} />}
              {single?.drive ? <DriveItems drive={single.drive} /> : <MenuSeparator />}
            </>
          )}
          {isTrash && (
            <>
              <MenuItem label={tTrash('restore')} disabled={!hasSelection} onClick={() => explorer.restoreFromTrash('selection')} />
              <MenuItem label={tTrash('empty')} disabled={explorer.trashCount === 0} onClick={explorer.emptyTrash} />
              <MenuSeparator />
            </>
          )}
          {canCopy && (
            <>
              <SendToMenu />
              <MenuSeparator />
            </>
          )}
          <NewMenu />
          <MenuSeparator />
          <MenuItem
            label={t('menu.file.shortcut')}
            disabled={!selectedItems.some((item) => item.path !== null)}
            onClick={explorer.createShortcutHere}
          />
          <MenuItem label={t('menu.file.delete')} disabled={!canCut && !(isTrash && hasSelection)} onClick={() => explorer.deleteSelection()} />
          <MenuItem label={t('menu.file.rename')} disabled={!single || !canRename(single)} onClick={() => single && explorer.beginRename(single.key)} />
          <MenuItem
            label={t('menu.file.properties')}
            disabled={state.location.kind === 'control' || state.location.kind === 'system'}
            onClick={() => explorer.showProperties(single)}
          />
          <MenuSeparator />
          <MenuItem label={t('menu.file.close')} onClick={() => useWindowsStore.getState().requestCloseWindow(explorer.windowId)} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      <WindowToolbarMenuButton label={t('menu.edit.label')}>
        <FloatingMenu>
          <MenuItem
            label={explorer.undoKind ? t(`menu.edit.undoKind.${explorer.undoKind}`) : t('menu.edit.undo')}
            info="Ctrl+Z"
            disabled={!explorer.undoKind}
            onClick={explorer.undo}
          />
          <MenuSeparator />
          <MenuItem label={t('menu.edit.cut')} info="Ctrl+X" disabled={!canCut} onClick={() => explorer.setClipboard('cut')} />
          <MenuItem label={t('menu.edit.copy')} info="Ctrl+C" disabled={!canCopy} onClick={() => explorer.setClipboard('copy')} />
          <MenuItem label={t('menu.edit.paste')} info="Ctrl+V" disabled={!canPaste} onClick={explorer.paste} />
          <MenuItem label={t('menu.edit.pasteShortcut')} disabled={!canPaste} onClick={explorer.pasteShortcut} />
          <MenuSeparator />
          <MenuItem label={t('menu.edit.copyTo')} disabled={!canCopy} onClick={() => setDialog({ kind: 'transfer', op: 'copy' })} />
          <MenuItem label={t('menu.edit.moveTo')} disabled={!canCut} onClick={() => setDialog({ kind: 'transfer', op: 'move' })} />
          <MenuSeparator />
          <MenuItem label={t('menu.edit.selectAll')} info="Ctrl+A" onClick={() => explorer.select(items.map((item) => item.key))} />
          <MenuItem
            label={t('menu.edit.invert')}
            onClick={() => explorer.select(items.map((item) => item.key).filter((key) => !explorer.isSelected(key)))}
          />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      <WindowToolbarMenuButton label={t('menu.view.label')}>
        <FloatingMenu>
          <MenuItem
            label={t('menu.view.statusBar')}
            mark={state.showStatusBar && 'check'}
            onClick={() => dispatch({ type: 'toggle', option: 'showStatusBar' })}
          />
          <MenuItem label={t('menu.view.explorerBar')}>
            <FloatingMenu>
              <MenuItem
                label={t('toolbar.search')}
                info="Ctrl+E"
                mark={state.pane === 'search' && 'check'}
                onClick={() => dispatch({ type: 'togglePane', pane: 'search' })}
              />
              <MenuItem label={t('menu.favorites.label')} disabled />
              <MenuItem
                label={t('toolbar.folders')}
                mark={state.pane === 'folders' && 'check'}
                onClick={() => dispatch({ type: 'togglePane', pane: 'folders' })}
              />
            </FloatingMenu>
          </MenuItem>
          <MenuSeparator />
          <ViewModeItems />
          <MenuSeparator />
          <ArrangeMenu />
          <MenuSeparator />
          {explorer.currentFolderPath !== null && canCustomize(explorer.currentFolderPath) && (
            <MenuItem label={t('menu.view.customize')} onClick={() => setDialog({ kind: 'properties', item: null, tab: 'customize' })} />
          )}
          <MenuItem label={t('menu.view.goTo')}>
            <FloatingMenu>
              <MenuItem label={t('toolbar.back')} disabled={state.back.length === 0} onClick={() => dispatch({ type: 'travel', steps: -1 })} />
              <MenuItem label={t('toolbar.forward')} disabled={state.forward.length === 0} onClick={() => dispatch({ type: 'travel', steps: 1 })} />
              <MenuItem label={t('toolbar.up')} disabled={!explorer.parent} onClick={() => explorer.parent && explorer.navigate(explorer.parent)} />
            </FloatingMenu>
          </MenuItem>
          <MenuItem label={t('menu.view.refresh')} info="F5" onClick={explorer.refresh} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      <WindowToolbarMenuButton label={t('menu.favorites.label')}>
        <FloatingMenu>
          <MenuItem
            label={t('menu.favorites.add')}
            disabled={explorer.currentFolderPath === null}
            onClick={() => explorer.currentFolderPath && addFavorite(locationTitle(state.location), urlOfPath(explorer.currentFolderPath))}
          />
          <MenuItem label={t('menu.favorites.organize')} onClick={() => explorer.navigate(folderLocation(SPECIAL_PATHS.favoris))} />
          <MenuSeparator />
          {[COMPUTER, folderLocation(SPECIAL_PATHS.myDocuments), folderLocation(SPECIAL_PATHS.favoris)].map((place) => (
            <MenuItem key={locationTitle(place)} label={locationTitle(place)} onClick={() => explorer.navigate(place)} />
          ))}
          <FavoriteItems onOpen={openPath} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      <WindowToolbarMenuButton label={t('menu.tools.label')}>
        <FloatingMenu>
          <MenuItem label={t('menu.tools.mapDrive')} onClick={() => mapNetworkDrive()} />
          <MenuItem label={t('menu.tools.unmapDrive')} onClick={() => noDriveToUnmap() ? setMessage({ title: t('network.unmapTitle'), text: t('network.nothingMapped'), icon: 'info' }) : unmapNetworkDrive()} />
          <MenuItem label={t('menu.tools.synchronize')} disabled />
          <MenuSeparator />
          <MenuItem label={t('menu.tools.folderOptions')} onClick={() => setDialog({ kind: 'folderOptions' })} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      <WindowToolbarMenuButton label={t('common:helpMenu')}>
        <FloatingMenu>
          <MenuItem label={t('menu.help.center')} onClick={() => openHelp()} />
          <MenuSeparator />
          <MenuItem label={t('menu.help.about')} onClick={() => setDialog({ kind: 'about' })} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

    </MenuBand>
  );
};
