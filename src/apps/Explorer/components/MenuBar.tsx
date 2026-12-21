import React from 'react';
import styles from './chrome.module.scss';

import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarMenuButton } from '@/components/atoms/WindowToolbarMenuButton/WindowToolbarMenuButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { useWindowsStore } from '@/common/stores/windowsStore';

import WindowsBrand from '@/assets/explorer-toolbar-windows-icon.png';

import { useExplorer } from '../useExplorer';
import { SortKey, VIEW_MODES } from '../model';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Nom' },
  { key: 'size', label: 'Taille' },
  { key: 'type', label: 'Type' },
  { key: 'modifiedAt', label: 'Modifié le' },
];

/** Barre de menus de l'Explorateur (6 menus fixes, contenu contextuel). */
export const MenuBar: React.FC = () => {
  const explorer = useExplorer();
  const {
    windowId,
    state,
    selectedItems,
    currentFolderPath,
    canPaste,
    open,
    refresh,
    createFolder,
    createTextFile,
    beginRename,
    deleteSelection,
    cut,
    copy,
    paste,
    selectAll,
    setView,
    setSort,
    toggleTree,
    toggleStatusBar,
    openDialog,
  } = explorer;

  const sel = selectedItems;
  const single = sel.length === 1 ? sel[0] : null;
  const hasEditableSel = sel.some((it) => it.editable);
  const hasCopyableSel = sel.some((it) => it.kind !== 'drive' && it.path !== null);
  const inFolder = currentFolderPath !== null;

  const closeSelf = () => useWindowsStore.getState().requestCloseWindow(windowId);

  return (
    <WindowToolbar variant="gradient" className={styles.menuToolbar}>
      {/* Fichier */}
      <WindowToolbarMenuButton label="Fichier">
        <FloatingMenu>
          {single && <MenuItem label="Ouvrir" onClick={() => open(single)} />}
          <MenuItem label="Nouveau" disabled={!inFolder}>
            <FloatingMenu>
              <MenuItem label="Dossier" onClick={createFolder} />
              <MenuItem label="Document texte" onClick={createTextFile} />
            </FloatingMenu>
          </MenuItem>
          <MenuSeparator />
          <MenuItem label="Supprimer" disabled={!hasEditableSel} onClick={deleteSelection} />
          <MenuItem
            label="Renommer"
            disabled={!single || !single.editable}
            onClick={() => single && beginRename(single.key)}
          />
          <MenuItem label="Propriétés" onClick={() => openDialog({ kind: 'properties', item: single })} />
          <MenuSeparator />
          <MenuItem label="Fermer" onClick={closeSelf} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      {/* Édition */}
      <WindowToolbarMenuButton label="Édition">
        <FloatingMenu>
          <MenuItem label="Annuler" info="Ctrl+Z" disabled />
          <MenuSeparator />
          <MenuItem label="Couper" info="Ctrl+X" disabled={!hasEditableSel} onClick={cut} />
          <MenuItem label="Copier" info="Ctrl+C" disabled={!hasCopyableSel} onClick={copy} />
          <MenuItem label="Coller" info="Ctrl+V" disabled={!canPaste} onClick={paste} />
          <MenuSeparator />
          <MenuItem label="Sélectionner tout" info="Ctrl+A" onClick={selectAll} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      {/* Affichage */}
      <WindowToolbarMenuButton label="Affichage">
        <FloatingMenu>
          <MenuItem
            label="Barre d'état"
            mark={state.showStatusBar && 'check'}
            onClick={toggleStatusBar}
          />
          <MenuItem label="Volet d'exploration">
            <FloatingMenu>
              <MenuItem label="Dossiers" mark={state.showTree && 'check'} onClick={toggleTree} />
            </FloatingMenu>
          </MenuItem>
          <MenuSeparator />
          {VIEW_MODES.map((v) => (
            <MenuItem
              key={v.mode}
              label={v.label}
              mark={state.viewMode === v.mode && 'bullet'}
              onClick={() => setView(v.mode)}
            />
          ))}
          <MenuSeparator />
          <MenuItem label="Réorganiser les icônes par">
            <FloatingMenu>
              {SORTS.map((s) => (
                <MenuItem
                  key={s.key}
                  label={s.label}
                  mark={state.sortKey === s.key && 'bullet'}
                  onClick={() => setSort(s.key)}
                />
              ))}
            </FloatingMenu>
          </MenuItem>
          <MenuSeparator />
          <MenuItem label="Actualiser" onClick={refresh} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      {/* Favoris */}
      <WindowToolbarMenuButton label="Favoris">
        <FloatingMenu>
          <MenuItem label="Ajouter aux Favoris..." disabled />
          <MenuItem label="Organiser les Favoris..." disabled />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      {/* Outils */}
      <WindowToolbarMenuButton label="Outils">
        <FloatingMenu>
          <MenuItem label="Connecter un lecteur réseau..." disabled />
          <MenuItem label="Déconnecter un lecteur réseau..." disabled />
          <MenuSeparator />
          <MenuItem label="Options des dossiers..." onClick={() => openDialog({ kind: 'folderOptions' })} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      {/* ? */}
      <WindowToolbarMenuButton label="?">
        <FloatingMenu>
          <MenuItem label="Centre d'aide et de support" disabled />
          <MenuSeparator />
          <MenuItem label="À propos de Windows" onClick={() => openDialog({ kind: 'about' })} />
        </FloatingMenu>
      </WindowToolbarMenuButton>

      <img src={WindowsBrand} className={styles.windowsBrand} alt="" aria-hidden />
    </WindowToolbar>
  );
};
