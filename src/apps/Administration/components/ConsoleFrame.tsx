import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import FolderIcon from '@/assets/windows-icons/folder-16.png';
import HelpIcon from '@/assets/windows-icons/shell32.dll_14_263-10.png';
import ConsoleIcon from '@/assets/icons/computer-management.svg';

export interface ConsoleAction extends MenuEntry {
  /** Présent : l'action a aussi son bouton dans la barre d'outils. */
  icon?: string;
}

interface ConsoleFrameProps {
  windowId: string;
  /** Arborescence de gauche, propre à la console. */
  tree?: React.ReactNode;
  actions?: (ConsoleAction | null)[];
  children: React.ReactNode;
}

/** Cadre de la Microsoft Management Console : menus, barre d'outils, arborescence et détails. */
export const ConsoleFrame: React.FC<ConsoleFrameProps> = ({ windowId, tree, actions = [], children }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'console' });
  const { t: tCommon } = useTranslation();
  const [showsTree, setShowsTree] = useState(true);
  const [showsAbout, setShowsAbout] = useState(false);
  return (
    <div className={styles.console}>
      <MenuBar
        menus={[
          { label: t('file'), items: [{ label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) }] },
          { label: t('action'), items: actions.length > 0 ? actions : [{ label: t('noAction'), disabled: true }] },
          { label: t('view'), items: [{ label: t('tree'), mark: showsTree && 'check', disabled: !tree, onClick: () => setShowsTree(!showsTree) }] },
          { label: tCommon('helpMenu'), items: [{ label: t('help'), onClick: () => openHelp() }, null, { label: t('about'), onClick: () => setShowsAbout(true) }] },
        ]}
      />
      <WindowToolbar className={styles.toolbar}>
        {tree && <WindowToolbarButton icon={FolderIcon} title={t('tree')} aria-label={t('tree')} aria-pressed={showsTree} onClick={() => setShowsTree(!showsTree)} />}
        {actions.map(
          (action) =>
            action?.icon && (
              <WindowToolbarButton key={action.label} icon={action.icon} title={action.label} aria-label={action.label} disabled={action.disabled} onClick={action.onClick} />
            )
        )}
        <WindowToolbarButton icon={HelpIcon} title={t('help')} aria-label={t('help')} onClick={() => openHelp()} />
      </WindowToolbar>
      <div className={styles.panes}>
        {tree && showsTree && <div className={styles.tree}>{tree}</div>}
        <div className={styles.details}>{children}</div>
      </div>
      {showsAbout && <AboutDialog windowId={windowId} title={t('about')} program="Microsoft Management Console" icon={ConsoleIcon} onClose={() => setShowsAbout(false)} />}
    </div>
  );
};

/** Ce que reçoit chaque composant d'une console. */
export interface SnapInProps {
  windowId: string;
  tree?: React.ReactNode;
}
