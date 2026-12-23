import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './remoteDesktop.module.scss';

import { useComputerStore } from '@/common/stores/computerStore';
import ComputerIcon from '@/assets/remote-desktop/computer-small.png';
import GroupIcon from '@/assets/remote-desktop/group-small.png';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { At } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import { remoteDesktopHosts } from '../hosts';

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
  const [hosts] = useState(remoteDesktopHosts);
  /** Rang de l'ordinateur choisi ; -1 : le groupe de travail. */
  const [chosen, setChosen] = useState(-1);
  const [isEmpty, setIsEmpty] = useState(false);

  const expand = (next: boolean) => {
    if (next && hosts.length === 0) setIsEmpty(true);
    else setIsExpanded(next);
    if (!next) setChosen(-1);
  };

  return (
    <>
      <PageDialog
        windowId={windowId}
        title={t('browse.title')}
        size={[378, 283]}
        ok={[212, 249]}
        cancel={[292, 249]}
        isValid={chosen >= 0}
        onSubmit={() => {
          onSelect(hosts[chosen].name);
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
              else if (key === 'ArrowDown' && isExpanded) setChosen(Math.min(hosts.length - 1, chosen + 1));
              else if (key === 'ArrowUp') setChosen(Math.max(-1, chosen - 1));
            }}
          >
            <div role="treeitem" aria-expanded={isExpanded} aria-selected={chosen < 0} onClick={() => setChosen(-1)} onDoubleClick={() => expand(!isExpanded)}>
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
            {isExpanded &&
              hosts.map(({ id, name }, index) => (
                <div key={id} role="treeitem" aria-level={2} aria-selected={chosen === index} onClick={() => setChosen(index)} onDoubleClick={() => onSelect(name)}>
                  <img src={ComputerIcon} alt="" />
                  <span>{name}</span>
                </div>
              ))}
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
