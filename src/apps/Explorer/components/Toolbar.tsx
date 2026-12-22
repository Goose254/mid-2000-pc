import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './chrome.module.scss';

import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';

import BackIcon from '@/assets/explorer-icons/back.png';
import FoldersIcon from '@/assets/explorer-icons/folders.png';
import ForwardIcon from '@/assets/explorer-icons/forward.png';
import SearchIcon from '@/assets/explorer-icons/search.png';
import UpIcon from '@/assets/explorer-icons/up.png';
import ViewsIcon from '@/assets/explorer-icons/views.png';

import { Location, locationTitle } from '../model';
import { useExplorer } from '../useExplorer';
import { ViewModeItems } from './menus';

/** Longueur maximale des historiques déroulants, comme sous XP. */
const MAX_HISTORY = 9;

/** Bouton de navigation suivi de la flèche qui déroule son historique. */
const HistoryButton: React.FC<{
  icon: string;
  title: string;
  label?: string;
  /** Emplacements atteints, du plus proche au plus lointain. */
  places: Location[];
  onTravel: (steps: number) => void;
}> = ({ icon, title, label, places, onTravel }) => (
  <span className={styles.splitButton} data-split-button="">
    <WindowToolbarButton icon={icon} label={label} title={title} disabled={places.length === 0} onClick={() => onTravel(1)} />
    <WindowToolbarButton className={styles.historyArrow} aria-label={`${title} ▾`} disabled={places.length === 0}>
      <FloatingMenu>
        {places.slice(0, MAX_HISTORY).map((place, index) => (
          <MenuItem key={index} label={locationTitle(place)} onClick={() => onTravel(index + 1)} />
        ))}
      </FloatingMenu>
    </WindowToolbarButton>
  </span>
);

/** Barre d'outils standard : navigation, Rechercher, Dossiers, Affichages. */
export const Toolbar: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, options, dispatch, parent, navigate } = useExplorer();
  // Les catégories du Panneau de configuration n'ont qu'un seul affichage.
  const showsCategories = state.location.kind === 'control' && !options.classicControlPanel;
  const travel = (steps: number) => dispatch({ type: 'travel', steps });

  return (
    <WindowToolbar variant="gradient" className={styles.navToolbar}>
      <HistoryButton
        icon={BackIcon}
        label={t('toolbar.back')}
        title={t('toolbar.back')}
        places={[...state.back].reverse()}
        onTravel={(steps) => travel(-steps)}
      />
      <HistoryButton icon={ForwardIcon} title={t('toolbar.forward')} places={state.forward} onTravel={travel} />
      <WindowToolbarButton
        icon={UpIcon}
        title={t('toolbar.up')}
        aria-label={t('toolbar.up')}
        disabled={!parent}
        onClick={() => parent && navigate(parent)}
      />
      <MenuSeparator direction="vertical" className={styles.separator} />
      <WindowToolbarButton
        icon={SearchIcon}
        label={t('toolbar.search')}
        onClick={() => dispatch({ type: 'togglePane', pane: 'search' })}
        className={state.pane === 'search' ? styles.toolbarActive : undefined}
        aria-pressed={state.pane === 'search'}
      />
      <WindowToolbarButton
        icon={FoldersIcon}
        label={t('toolbar.folders')}
        onClick={() => dispatch({ type: 'togglePane', pane: 'folders' })}
        className={`${styles.folders} ${state.pane === 'folders' ? styles.toolbarActive : ''}`}
        aria-pressed={state.pane === 'folders'}
      />
      <MenuSeparator direction="vertical" className={styles.separator} />
      <WindowToolbarButton icon={ViewsIcon} disabled={showsCategories} title={t('toolbar.views')} aria-label={t('toolbar.views')}>
        <FloatingMenu>
          <ViewModeItems />
        </FloatingMenu>
      </WindowToolbarButton>
    </WindowToolbar>
  );
};
