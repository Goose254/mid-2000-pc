import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './remoteDesktop.module.scss';

import { useComputerStore } from '@/common/stores/computerStore';
import { isOnline } from '@/common/stores/networkStore';
import ComputerIcon from '@/assets/remote-desktop/computer-small.png';
import GroupIcon from '@/assets/remote-desktop/group-small.png';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { REMOTE } from '../hosts';

interface BrowseDialogProps {
  windowId: string;
  onSelect: (name: string) => void;
  onClose: () => void;
}

/** « Rechercher des ordinateurs » : ceux du groupe de travail qui acceptent le Bureau à distance. */
export const BrowseDialog: React.FC<BrowseDialogProps> = ({ windowId, onSelect, onClose }) => {
  const { t } = useTranslation('RemoteDesktop');
  const workgroup = useComputerStore((state) => state.workgroup);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isChosen, setIsChosen] = useState(false);
  const [isEmpty, setIsEmpty] = useState(false);

  const expand = (next: boolean) => {
    if (next && !isOnline()) setIsEmpty(true);
    else setIsExpanded(next);
    if (!next) setIsChosen(false);
  };

  return (
    <>
      <PageDialog
        windowId={windowId}
        title={t('browse.title')}
        size={[378, 283]}
        ok={[212, 249]}
        cancel={[292, 249]}
        isValid={isChosen}
        onSubmit={() => {
          onSelect(REMOTE.name);
          return false;
        }}
        onClose={onClose}
      >
        <At box={[10, 11, 357]}>{t('browse.label')}</At>
        <At box={[10, 28, 357, 205]}>
          <div
            role="tree"
            aria-label={t('browse.label')}
            tabIndex={0}
            data-autofocus=""
            className={styles.tree}
            onKeyDown={({ key }) => {
              if (key === 'ArrowRight') expand(true);
              else if (key === 'ArrowLeft') expand(false);
              else if (key === 'ArrowDown') setIsChosen(isExpanded);
              else if (key === 'ArrowUp') setIsChosen(false);
            }}
          >
            <div role="treeitem" aria-expanded={isExpanded} aria-selected={!isChosen} onClick={() => setIsChosen(false)} onDoubleClick={() => expand(!isExpanded)}>
              <i
                className={styles.expander}
                data-open={isExpanded ? '' : undefined}
                onClick={(event) => {
                  event.stopPropagation();
                  expand(!isExpanded);
                }}
                onDoubleClick={(event) => event.stopPropagation()}
              />
              <img src={GroupIcon} alt="" />
              <span>{workgroup}</span>
            </div>
            {isExpanded && (
              <div role="treeitem" aria-level={2} aria-selected={isChosen} onClick={() => setIsChosen(true)} onDoubleClick={() => onSelect(REMOTE.name)}>
                <img src={ComputerIcon} alt="" />
                <span>{REMOTE.name}</span>
              </div>
            )}
          </div>
        </At>
      </PageDialog>
      {isEmpty && (
        <MessageBox
          windowId={windowId}
          title={t('title')}
          icon="info"
          message={t('browse.none', { name: workgroup })}
          confirmLabel="OK"
          onConfirm={() => setIsEmpty(false)}
        />
      )}
    </>
  );
};
