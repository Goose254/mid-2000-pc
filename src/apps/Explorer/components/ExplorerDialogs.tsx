import React from 'react';
import { useTranslation } from 'react-i18next';

import { ROOT_PATH, useFsStore } from '@/common/fs';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { FolderPicker } from '@/components/organisms/FolderPicker/FolderPicker';
import { PropertiesDialog } from '@/components/organisms/PropertiesDialog/PropertiesDialog';

import { driveToItem, entryToItem, ExplorerItem } from '../items';
import { COMPUTER, driveAt, isDriveRoot, Location, locationIcon, SPECIAL_PATHS, VIRTUAL_DRIVES } from '../model';
import { useExplorer } from '../useExplorer';
import { FolderOptionsDialog } from './FolderOptionsDialog';

/** Ce que décrit « Propriétés » quand rien n'est sélectionné. */
const locationTarget = (location: Location): ExplorerItem | 'recycleBin' => {
  if (location.kind === 'trash') return 'recycleBin';
  const path = location.kind === 'folder' ? location.path : ROOT_PATH;
  const stat = isDriveRoot(path) ? null : useFsStore.getState().stat(path);
  return stat ? entryToItem(stat) : driveToItem(driveAt(path) ?? VIRTUAL_DRIVES[0]);
};

/** Boîte de dialogue ou message ouvert dans la fenêtre. */
export const ExplorerDialogs: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tDialog } = useTranslation('common', { keyPrefix: 'dialog' });
  const { windowId, state, dialog, setDialog, message, setMessage, currentFolderPath, transferSelection } = useExplorer();
  const closeDialog = () => setDialog(null);

  return (
    <>
      {dialog?.kind === 'properties' && (
        <PropertiesDialog windowId={windowId} target={dialog.item ?? locationTarget(state.location)} tab={dialog.tab} onClose={closeDialog} />
      )}
      {dialog?.kind === 'folderOptions' && <FolderOptionsDialog windowId={windowId} onClose={closeDialog} />}
      {dialog?.kind === 'about' && (
        <AboutDialog
          windowId={windowId}
          title={t('about.title')}
          program="Windows"
          icon={locationIcon(COMPUTER, 32)}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === 'transfer' && (
        <FolderPicker
          windowId={windowId}
          title={t(`transfer.${dialog.op}Title`)}
          message={t(`transfer.${dialog.op}Message`)}
          confirmLabel={t(`transfer.${dialog.op}`)}
          initialDirectory={currentFolderPath ?? SPECIAL_PATHS.myDocuments}
          onSelect={(path) => {
            closeDialog();
            transferSelection(path, dialog.op);
          }}
          onClose={closeDialog}
        />
      )}
      {message && (
        <MessageBox
          windowId={windowId}
          title={message.title}
          icon={message.icon}
          message={message.text}
          confirmLabel={tDialog(message.onConfirm ? 'yes' : 'ok')}
          onConfirm={() => {
            setMessage(null);
            message.onConfirm?.();
          }}
          cancelLabel={message.onConfirm && tDialog('no')}
          onCancel={() => setMessage(null)}
        />
      )}
    </>
  );
};
