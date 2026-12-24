import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { useHistoryButtons } from '@/common/utils/useHistoryButtons';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { WindowToolbar } from '@/components/atoms/WindowToolbar/WindowToolbar';
import { WindowToolbarButton } from '@/components/atoms/WindowToolbarButton/WindowToolbarButton';
import { MenuBar, MenuEntry } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import BackIcon from '@/assets/console/back.png';
import ForwardIcon from '@/assets/console/forward.png';
import HelpIcon from '@/assets/console/help.png';
import TreeIcon from '@/assets/console/tree.png';
import UpIcon from '@/assets/console/up.png';
import ConsoleIcon from '@/assets/icons/computer-management.svg';
import { ConsoleNavigationContext } from './consoleNavigation';

export interface ConsoleAction extends MenuEntry {
  /** Présent : l'action a aussi son bouton dans la barre d'outils. */
  icon?: string;
  /** Bouton de la console elle-même (« Propriétés », « Imprimer »), rangé avant l'aide. */
  isStandard?: boolean;
  /** Ce que dit la barre d'état quand le bouton est survolé. */
  hint?: string;
}

interface ConsoleFrameProps {
  windowId: string;
  /** Arborescence de gauche, propre à la console. */
  tree?: React.ReactNode;
  actions?: (ConsoleAction | null)[];
  /** Boutons propres au composant, quand ils ne suivent pas l'ordre du menu ; `null` pour un trait. */
  tools?: (ConsoleAction | null)[];
  /** Commandes propres au composant dans le menu « Affichage ». */
  views?: (MenuEntry | null)[];
  children: React.ReactNode;
}

/** Cadre de la Microsoft Management Console : menus, barre d'outils, arborescence et détails. */
export const ConsoleFrame: React.FC<ConsoleFrameProps> = ({ windowId, tree, actions = [], tools, views, children }) => {
  const { t } = useTranslation('Administration', { keyPrefix: 'console' });
  const { t: tCommon } = useTranslation();
  const [isTreeShown, setIsTreeShown] = useState(true);
  const navigation = useContext(ConsoleNavigationContext);
  const { back, forward, up, showsTree, setShowsTree } = navigation ?? { showsTree: isTreeShown, setShowsTree: setIsTreeShown };
  useHistoryButtons(windowId, (step) => (step < 0 ? back : forward)?.());
  const [hint, setHint] = useState('');
  const [showsAbout, setShowsAbout] = useState(false);
  const button = ({ label, icon, hint: text, disabled, onClick }: ConsoleAction) => (
    <WindowToolbarButton
      key={label}
      icon={icon}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHint(text ?? '')}
      onMouseLeave={() => setHint('')}
    />
  );
  const buttons = actions.filter((action): action is ConsoleAction => Boolean(action?.icon));
  const standard = buttons.filter(({ isStandard }) => isStandard);
  const own = tools ?? buttons.filter(({ isStandard }) => !isStandard);
  return (
    <div className={styles.console}>
      <MenuBar
        menus={[
          { label: t('file'), items: [{ label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) }] },
          { label: t('action'), items: actions.length > 0 ? actions : [{ label: t('noAction'), disabled: true }] },
          { label: t('view'), items: [...(views ? [...views, null] : []), { label: t('tree'), mark: Boolean(tree) && showsTree && 'check', disabled: !tree, onClick: () => setShowsTree(!showsTree) }] },
          { label: tCommon('helpMenu'), items: [{ label: t('help'), onClick: () => openHelp() }, null, { label: t('about'), onClick: () => setShowsAbout(true) }] },
        ]}
      />
      <WindowToolbar className={styles.toolbar}>
        {button({ label: t('back'), icon: BackIcon, disabled: !back, onClick: back })}
        {button({ label: t('forward'), icon: ForwardIcon, disabled: !forward, onClick: forward })}
        <i />
        {navigation && button({ label: t('up'), icon: UpIcon, disabled: !up, onClick: up })}
        {tree && button({ label: t('showTree'), icon: TreeIcon, hint: t('showTreeHint'), onClick: () => setShowsTree(!showsTree) })}
        {tree && <i />}
        {standard.map(button)}
        {standard.length > 0 && <i />}
        {button({ label: t('help'), icon: HelpIcon, onClick: () => openHelp() })}
        {own.length > 0 && <i />}
        {own.map((action, index) => (action ? button(action) : <i key={index} />))}
      </WindowToolbar>
      <div className={styles.panes}>
        {tree && showsTree && <div className={styles.tree}>{tree}</div>}
        <div className={styles.details}>{children}</div>
      </div>
      <WindowStatusBar className={styles.statusBar}>
        <StatusBarItem>{hint}</StatusBarItem>
        <StatusBarItem />
        <StatusBarItem />
      </WindowStatusBar>
      {showsAbout && <AboutDialog windowId={windowId} title={t('about')} program="Microsoft Management Console" icon={ConsoleIcon} onClose={() => setShowsAbout(false)} />}
    </div>
  );
};

/** Ce que reçoit chaque composant d'une console. */
export interface SnapInProps {
  windowId: string;
  tree?: React.ReactNode;
}
