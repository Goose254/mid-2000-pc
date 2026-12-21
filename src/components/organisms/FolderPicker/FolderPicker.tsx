import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './FolderPicker.module.scss';

import { TreeView } from '@/apps/Explorer/components/TreeView';
import { folderLocation } from '@/apps/Explorer/model';
import type { Location } from '@/apps/Explorer/locations';
import { Button } from '@/components/atoms/Button/Button';
import { Dialog } from '@/components/organisms/Dialog/Dialog';

interface FolderPickerProps {
  windowId?: string;
  title: string;
  message: string;
  confirmLabel: string;
  initialDirectory: string;
  onSelect: (path: string) => void;
  onClose: () => void;
}

/** Choix d'un dossier dans l'arborescence (« Copier les éléments »...). */
export const FolderPicker: React.FC<FolderPickerProps> = ({
  windowId,
  title,
  message,
  confirmLabel,
  initialDirectory,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation();
  const [location, setLocation] = useState<Location>(() => folderLocation(initialDirectory));
  const confirm = () => {
    if (location.kind === 'folder') onSelect(location.path);
  };

  return (
    <Dialog windowId={windowId} title={title} onClose={onClose} onEnter={confirm}>
      <div className={styles.picker}>
        <p>{message}</p>
        <div className={styles.tree} data-autofocus="">
          <TreeView
            label={message}
            location={location}
            showHidden={false}
            onSelect={(node) => node.location && setLocation(node.location)}
          />
        </div>
        <div className={styles.buttons}>
          <Button disabled={location.kind !== 'folder'} onClick={confirm}>
            {confirmLabel}
          </Button>
          <Button onClick={onClose}>{t('dialog.cancel')}</Button>
        </div>
      </div>
    </Dialog>
  );
};
