import React from 'react';
import { useTranslation } from 'react-i18next';

import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';

import { useExplorer } from '../useExplorer';
import { VIEW_MODES } from '../model';
import type { SortKey } from '../model';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Nom' },
  { key: 'size', label: 'Taille' },
  { key: 'type', label: 'Type' },
  { key: 'modifiedAt', label: 'Modifié le' },
];

/** Menu contextuel (clic droit) de l'Explorateur, dépendant de la cible. */
export const ExplorerContextMenu: React.FC = () => {
  const { t: tTrash } = useTranslation('common', { keyPrefix: 'explorer.recycleBin' });
  const explorer = useExplorer();
  const {
    contextMenu,
    closeContextMenu,
    open,
    cut,
    copy,
    paste,
    canPaste,
    deleteSelection,
    beginRename,
    createFolder,
    createTextFile,
    refresh,
    setView,
    setSort,
    openDialog,
    state,
    currentFolderPath,
    trashCount,
    restoreFromTrash,
    emptyTrash,
  } = explorer;

  if (!contextMenu) return null;
  const target = contextMenu.target;
  const inTrash = state.location.kind === 'trash';

  let content: React.ReactNode;

  if (target && inTrash) {
    // Menu d'un élément de la Corbeille : on le restaure, on ne l'ouvre pas.
    // (Le clic droit a déjà sélectionné l'élément ciblé.)
    content = (
      <>
        <MenuItem label={tTrash('restore')} primary onClick={() => restoreFromTrash('selection')} />
        <MenuSeparator />
        <MenuItem label="Couper" disabled />
        <MenuSeparator />
        <MenuItem label="Supprimer" disabled />
        <MenuSeparator />
        <MenuItem label="Propriétés" onClick={() => openDialog({ kind: 'properties', item: target })} />
      </>
    );
  } else if (target) {
    // Menu d'un élément (fichier / dossier / lecteur)
    const editable = target.editable;
    const isDrive = target.kind === 'drive';
    const copyable = !isDrive && target.path !== null;
    content = (
      <>
        <MenuItem label="Ouvrir" primary onClick={() => open(target)} />
        {target.kind !== 'file' && <MenuItem label="Explorer" onClick={() => open(target)} />}
        {target.kind !== 'file' && <MenuItem label="Rechercher..." disabled />}
        {target.kind === 'file' && <MenuItem label="Imprimer" disabled />}
        <MenuSeparator />
        {!isDrive && (
          <>
            <MenuItem label="Envoyer vers">
              <FloatingMenu>
                <MenuItem label="Bureau (créer un raccourci)" disabled />
                <MenuItem label="Destinataire" disabled />
                <MenuItem label="Dossier compressé" disabled />
              </FloatingMenu>
            </MenuItem>
            <MenuSeparator />
          </>
        )}
        <MenuItem label="Couper" disabled={!editable} onClick={cut} />
        <MenuItem label="Copier" disabled={!copyable} onClick={copy} />
        <MenuSeparator />
        <MenuItem label="Créer un raccourci" disabled />
        <MenuItem label="Supprimer" disabled={!editable} onClick={deleteSelection} />
        <MenuItem label="Renommer" disabled={!editable} onClick={() => beginRename(target.key)} />
        <MenuSeparator />
        <MenuItem label="Propriétés" onClick={() => openDialog({ kind: 'properties', item: target })} />
      </>
    );
  } else {
    // Menu d'une zone vide
    const inFolder = currentFolderPath !== null;
    content = (
      <>
        <MenuItem label="Affichage">
          <FloatingMenu>
            {VIEW_MODES.map((v) => (
              <MenuItem
                key={v.mode}
                label={v.label}
                mark={state.viewMode === v.mode && 'bullet'}
                onClick={() => setView(v.mode)}
              />
            ))}
          </FloatingMenu>
        </MenuItem>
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
        <MenuItem label="Actualiser" onClick={refresh} />
        <MenuSeparator />
        <MenuItem label="Coller" disabled={!canPaste} onClick={paste} />
        <MenuItem label="Coller le raccourci" disabled />
        <MenuSeparator />
        <MenuItem label="Nouveau" disabled={!inFolder}>
          <FloatingMenu>
            <MenuItem label="Dossier" onClick={createFolder} />
            <MenuItem label="Document texte" onClick={createTextFile} />
          </FloatingMenu>
        </MenuItem>
        <MenuSeparator />
        {inTrash && (
          <>
            <MenuItem label={tTrash('empty')} disabled={trashCount === 0} onClick={emptyTrash} />
            <MenuSeparator />
          </>
        )}
        <MenuItem label="Propriétés" onClick={() => openDialog({ kind: 'properties', item: null })} />
      </>
    );
  }

  return (
    <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={closeContextMenu}>
      {content}
    </ContextMenu>
  );
};
