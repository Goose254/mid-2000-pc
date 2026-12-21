import React from 'react';
import { OverlayScrollbarsComponent } from 'overlayscrollbars-react';
import styles from './chrome.module.scss';

import { ExplorerProvider } from '../ExplorerContext';
import { useExplorer } from '../useExplorer';
import { Location } from '../model';

import { MenuBar } from './MenuBar';
import { Toolbar } from './Toolbar';
import { AddressBar } from './AddressBar';
import { TaskPane } from './TaskPane';
import { FolderTree } from './FolderTree';
import { CategoryView } from './CategoryView';
import { ContentView } from './ContentView';
import { StatusBar } from './StatusBar';
import { ExplorerContextMenu } from './ExplorerContextMenu';
import { ExplorerDialogs } from './ExplorerDialogs';

/** Corps de l'Explorateur (une fois le contexte fourni). */
const ExplorerShell: React.FC = () => {
  const { state, options } = useExplorer();
  const showsCategories = state.location.kind === 'control' && !options.classicControlPanel;
  return (
    <div className={styles.explorer}>
      <MenuBar />
      <Toolbar />
      <AddressBar />
      <div className={styles.body}>
        {state.showTree && <FolderTree />}
        {!state.showTree && options.commonTasks && (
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
