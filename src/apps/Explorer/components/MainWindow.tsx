import React from 'react';
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react';
import styles from './chrome.module.scss';

import { ExplorerProvider } from '../ExplorerContext';
import { useExplorer } from '../useExplorer';
import type { ExplorerLaunchArgs } from '../locations';
import { Location } from '../model';
import { useResumeArgs } from '@/common/utils/useResumeArgs';

import { MenuBar } from './MenuBar';
import { Toolbar } from './Toolbar';
import { AddressBar } from './AddressBar';
import { TaskPane } from './TaskPane';
import { FolderTree } from './FolderTree';
import { SearchPane } from './SearchPane';
import { CategoryView } from './CategoryView';
import { ContentView } from './ContentView';
import { StatusBar } from './StatusBar';
import { ExplorerContextMenu } from './ExplorerContextMenu';
import { ExplorerDialogs } from './ExplorerDialogs';

/** Corps de l'Explorateur (une fois le contexte fourni). */
const ExplorerShell: React.FC = () => {
  const { windowId, state, dispatch, options } = useExplorer();
  useResumeArgs(windowId, () => ({ location: state.location, showTree: state.pane === 'folders' }) satisfies ExplorerLaunchArgs);
  const showsCategories = state.location.kind === 'control' && !options.classicControlPanel;
  return (
    <div
      className={styles.explorer}
      onKeyDown={(event) => {
        const isSearchKey = event.key === 'F3' || (event.ctrlKey && ['e', 'f'].includes(event.key.toLowerCase()));
        if (!isSearchKey) return;
        event.preventDefault();
        dispatch({ type: 'togglePane', pane: 'search' });
      }}
    >
      <MenuBar />
      <Toolbar />
      <AddressBar />
      <div className={styles.body}>
        {state.pane === 'folders' && <FolderTree />}
        {state.pane === 'search' && <SearchPane />}
        {state.pane === 'tasks' && options.commonTasks && (
          <OverlayScrollbarsComponent
            className={`overlayscrollbars-react ${styles.taskScroll}`}
            options={{ scrollbars: { autoHide: 'never', clickScroll: true } }}
            defer
          >
            <TaskPane />
          </OverlayScrollbarsComponent>
        )}
        {showsCategories ? <CategoryView /> : <ContentView />}
      </div>
      {state.showStatusBar && <StatusBar />}
      <ExplorerContextMenu />
      <ExplorerDialogs />
    </div>
  );
};

interface ExplorerMainWindowProps {
  windowId: string;
  initialLocation: Location;
  initialShowTree: boolean;
}

/** Fenêtre principale de l'Explorateur, branchée sur le système de fichiers. */
export const ExplorerMainWindow: React.FC<ExplorerMainWindowProps> = (props) => (
  <ExplorerProvider {...props}>
    <ExplorerShell />
  </ExplorerProvider>
);
