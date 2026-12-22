import React from 'react';
import { useTranslation } from 'react-i18next';
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react';
import styles from './chrome.module.scss';

import { PaneHeader } from '@/components/atoms/PaneHeader/PaneHeader';
import { driveToItem } from '../items';
import { VIRTUAL_DRIVES } from '../model';
import { useExplorer } from '../useExplorer';
import { TreeView } from './TreeView';

/** Volet « Dossiers » : arborescence du PC (Bureau, Poste de travail, C:...). */
export const FolderTree: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, dispatch, options, navigate, open } = useExplorer();

  return (
    <div className={styles.treePane}>
      <PaneHeader title={t('toolbar.folders')} closeLabel={t('closePane')} onClose={() => dispatch({ type: 'togglePane', pane: 'folders' })} />
      <OverlayScrollbarsComponent
        className={`overlayscrollbars-react ${styles.treeBody}`}
        options={{ scrollbars: { autoHide: 'never', clickScroll: true } }}
        defer
      >
        <TreeView
          label={t('toolbar.folders')}
          location={state.location}
          showHidden={options.showHidden}
          onSelect={(node) => {
            if (node.location) {
              navigate(node.location);
              return;
            }
            const drive = VIRTUAL_DRIVES.find((candidate) => node.id === `drive:${candidate.id}`);
            if (drive) open(driveToItem(drive));
          }}
        />
      </OverlayScrollbarsComponent>
    </div>
  );
};
