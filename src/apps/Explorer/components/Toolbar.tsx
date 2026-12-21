import React from 'react';
import styles from './chrome.module.scss';

import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';

import BackIcon from '@/assets/explorer-icons/back.png';
import ForwardIcon from '@/assets/explorer-icons/forward.png';
import UpIcon from '@/assets/explorer-icons/up.png';
import SearchIcon from '@/assets/explorer-icons/search.png';
import FoldersIcon from '@/assets/explorer-icons/folders.png';
import ViewsIcon from '@/assets/explorer-icons/views.png';

import { useExplorer } from '../useExplorer';
import { VIEW_MODES } from '../model';

/** Barre d'outils standard : navigation, Rechercher, Dossiers, Affichages. */
export const Toolbar: React.FC = () => {
  const { canBack, canForward, canUp, goBack, goForward, goUp, state, setView, toggleTree } = useExplorer();

  return (
    <WindowToolbar variant="gradient" className={styles.navToolbar}>
      <WindowToolbarButton
        icon={BackIcon}
        label="Précédente"
        disabled={!canBack}
        onClick={goBack}
      />
      <WindowToolbarButton
        icon={ForwardIcon}
        disabled={!canForward}
        onClick={goForward}
      />
      <WindowToolbarButton
        icon={UpIcon}
        title="Dossier parent"
        disabled={!canUp}
        onClick={goUp}
      />
      <MenuSeparator direction="vertical" />
      <WindowToolbarButton icon={SearchIcon} label="Rechercher" disabled />
      <WindowToolbarButton
        icon={FoldersIcon}
        label="Dossiers"
        onClick={toggleTree}
        className={state.showTree ? styles.toolbarActive : undefined}
        aria-pressed={state.showTree}
      />
      <MenuSeparator direction="vertical" />
      <WindowToolbarButton icon={ViewsIcon}>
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
      </WindowToolbarButton>
    </WindowToolbar>
  );
};
