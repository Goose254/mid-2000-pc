/** Entrées communes à la barre de menus, à la barre d'outils et au menu contextuel. */
import React from 'react';
import { askMedium, ejectMedium, openBurnWizard, openFormat } from '@/apps/Drives/actions';
import { autoPlay } from '@/apps/Drives/autoPlay';
import { isRecordable, pendingFiles } from '@/common/fs';
import { unmapDrive } from '@/common/network/shares';
import { useTranslation } from 'react-i18next';

import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { NewFileMenu } from '@/components/organisms/FileMenu/NewFileMenu';
import { SendToMenu as SendToFileMenu } from '@/components/organisms/FileMenu/SendToMenu';
import { columnLabelKey, columnsFor } from '../items';
import { letterOf, networkLetterOf, VIEW_MODES, VirtualDrive } from '../model';
import { useExplorer } from '../useExplorer';

export const ViewModeItems: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, dispatch } = useExplorer();
  return VIEW_MODES.map((mode) => (
    <MenuItem
      key={mode}
      label={t(`view.${mode}`)}
      mark={state.viewMode === mode && 'bullet'}
      onClick={() => dispatch({ type: 'setView', mode })}
    />
  ));
};

export const ArrangeMenu: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, dispatch } = useExplorer();
  const { location, sortKey, showGroups } = state;
  return (
    <MenuItem label={t('menu.view.arrange')}>
      <FloatingMenu>
        {columnsFor(location).map((column) => (
          <MenuItem
            key={column}
            label={t(columnLabelKey(column, location))}
            mark={sortKey === column && 'bullet'}
            onClick={() => dispatch({ type: 'setSort', key: column })}
          />
        ))}
        <MenuSeparator />
        <MenuItem
          label={t('menu.view.groups')}
          // Le Poste de travail est toujours groupé.
          mark={(showGroups || location.kind === 'computer') && 'check'}
          disabled={location.kind === 'computer'}
          onClick={() => dispatch({ type: 'toggle', option: 'showGroups' })}
        />
      </FloatingMenu>
    </MenuItem>
  );
};

/** Ce que l'on fait à un lecteur : le lancer, le graver, l'éjecter, le formater ou y mettre un disque. */
export const DriveItems: React.FC<{ drive: VirtualDrive }> = ({ drive }) => {
  const { t } = useTranslation('Explorer');
  const { medium } = drive;
  const letter = letterOf(drive);
  const isDisc = drive.id === 'D';
  if (drive.target) {
    return (
      <>
        <MenuItem label={t('menu.file.disconnect')} onClick={() => unmapDrive(networkLetterOf(drive))} />
        <MenuSeparator />
      </>
    );
  }
  return (
    <>
      {medium && drive.id !== 'A' && <MenuItem label={t('menu.file.autoPlay')} onClick={() => autoPlay(medium)} />}
      <MenuSeparator />
      {medium && isRecordable(medium) && (
        <>
          <MenuItem label={t('menu.file.burn')} disabled={pendingFiles(medium).length === 0} onClick={() => openBurnWizard()} />
          {medium.kind === 'cdrw' && <MenuItem label={t('menu.file.eraseDisc')} disabled={medium.root?.children.length === 0} onClick={() => openBurnWizard({ erase: true })} />}
          <MenuSeparator />
        </>
      )}
      {!isDisc && <MenuItem label={t('menu.file.format')} onClick={() => openFormat(letter)} />}
      {drive.id !== 'C' && <MenuItem label={t('menu.file.eject')} disabled={!medium} onClick={() => ejectMedium(letter)} />}
      {drive.id !== 'C' && drive.id !== 'E' && <MenuItem label={t('menu.file.insert')} onClick={() => askMedium(letter)} />}
      <MenuSeparator />
    </>
  );
};

export const NewMenu: React.FC = () => {
  const { create, currentFolderPath } = useExplorer();
  return <NewFileMenu dir={currentFolderPath} onCreate={create} />;
};

export const SendToMenu: React.FC = () => {
  const { copyablePaths, showTransferError } = useExplorer();
  return <SendToFileMenu paths={copyablePaths} onDone={showTransferError} />;
};
