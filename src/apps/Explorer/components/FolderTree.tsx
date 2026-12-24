import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './chrome.module.scss';

import { PaneHeader } from '@/components/atoms/PaneHeader/PaneHeader';
import { driveToItem } from '../items';
import { drives } from '../model';
import { useExplorer } from '../useExplorer';
import { TreeView } from './TreeView';

/** Volet « Dossiers » : arborescence du PC (Bureau, Poste de travail, C:...). */
export const FolderTree: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, dispatch, options, navigate, open } = useExplorer();

  return (
    <div className={styles.treePane}>
      <PaneHeader title={t('toolbar.folders')} closeLabel={t('closePane')} onClose={() => dispatch({ type: 'togglePane', pane: 'folders' })} />
      <div className={styles.treeBody}>
        <TreeView
          label={t('toolbar.folders')}
          location={state.location}
          showHidden={options.showHidden}
          onSelect={(node) => {
            if (node.location) {
              navigate(node.location);
              return;
            }
            const drive = drives().find((candidate) => node.id === `drive:${candidate.id}`);
            if (drive) open(driveToItem(drive));
          }}
        />
      </div>
    </div>
  );
};
