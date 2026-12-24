import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './StartMenu.module.scss';

import { isInstalled } from '@/common/stores/componentsStore';
import { isRemoteSession } from '@/common/network/link';
import { endRemoteSession } from '@/common/network/session';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { StartMenuClient, useStartMenuItemsStore } from '@/common/stores/startMenuItemsStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { getStartMenuShortcut, StartMenuSlot } from '@/apps/registry';
import { ExplorerLaunchArgs, PRINTERS } from '@/apps/Explorer/locations';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { fileIconSet, pickIcon } from '@/apps/Explorer/model';
import { openPath } from '@/apps/openPath';
import { getBaseName, useFsStore } from '@/common/fs';
import { useRecentDocumentsStore } from '@/common/stores/recentDocumentsStore';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { findProgram, openDefaultPrograms, ProgramNode, readPrograms, writeProgramFiles } from './programTree';
import { StartMenuContextMenu, StartMenuTarget } from './StartMenuContextMenu';
import { MenuCloseContext } from '@/components/molecules/PopupMenu/menuContext';
import { useMenuBehavior } from '@/components/molecules/PopupMenu/useMenuBehavior';
import { openRunDialog } from '@/components/organisms/RunDialog/openRunDialog';

import CloseSessionIcon from '@/assets/icons/log-off.svg';
import ShutdownComputerIcon from '@/assets/icons/shut-down.svg';
import IEIcon from '@/assets/icons/internet-explorer.svg';
import OEIcon from '@/assets/icons/outlook-express.svg';

import MyRecentDocumentsIcon from '@/assets/icons/recent-documents.svg';
import DefaultProgramsIcon from '@/assets/icons/default-programs.svg';
import PrintersIcon from '@/assets/icons/printers.svg';
import HelpAndSupportIcon from '@/assets/icons/help.svg';
import SearchIcon from '@/assets/icons/search.svg';
import RunIcon from '@/assets/icons/run.svg';

/** Entrées de 40 px que la colonne de gauche contient ; Windows y montre moins de programmes fréquents quand on en épingle. */
const LEFT_ENTRIES = 8;

/** Un clic droit là où Windows n'a pas de menu. */
const ignoreContextMenu = (event: React.MouseEvent) => {
  event.preventDefault();
  event.stopPropagation();
};

/** « Mes documents récents » : les documents qui existent encore. */
const RecentDocumentsItem: React.FC = () => {
  const { t } = useTranslation();
  const { paths, clear } = useRecentDocumentsStore();
  const fs = useFsStore.getState();
  const documents = paths.filter((path) => fs.exists(path));
  return (
    <MenuItem variant="startSecondary" label={t('startMenu.recentDocuments')} icon={MyRecentDocumentsIcon} primary onContextMenu={ignoreContextMenu}>
      <FloatingMenu variant="startMenu">
        {documents.length === 0 && <MenuItem label={t('startMenu.recentEmpty')} disabled />}
        {documents.map((path) => (
          <MenuItem key={path} label={getBaseName(path)} icon={pickIcon(fileIconSet(path), 16)} title={path} onClick={() => openPath(path)} />
        ))}
        {documents.length > 0 && <MenuSeparator variant="startPrimaryContextual" />}
        {documents.length > 0 && <MenuItem label={t('startMenu.recentClear')} onClick={clear} />}
      </FloatingMenu>
    </MenuItem>
  );
};

type ShowMenu = (event: React.MouseEvent, target: StartMenuTarget) => void;

/** Un menu de « Tous les programmes » ; `id` est celui de son dossier. */
const ProgramItems: React.FC<{ id: string; nodes: ProgramNode[]; showMenu: ShowMenu }> = ({ id, nodes, showMenu }) => {
  const { t } = useTranslation();
  return (
    <>
      {nodes.map((node) => (
        <MenuItem
          key={node.id}
          label={node.label}
          icon={node.icon}
          disabled={node.isDisabled}
          onClick={node.open}
          onContextMenu={(event) => showMenu(event, { kind: 'program', node, menu: id, siblings: nodes })}
        >
          {node.children && (
            <FloatingMenu variant="startMenu" onContextMenu={ignoreContextMenu}>
              {node.children.length === 0 && <MenuItem label={t('startMenu.recentEmpty')} disabled />}
              <ProgramItems id={node.id} nodes={node.children} showMenu={showMenu} />
            </FloatingMenu>
          )}
        </MenuItem>
      ))}
    </>
  );
};

interface StartMenuProps {
  /** Bouton Démarrer, qui ouvre et referme lui-même le menu. */
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Menu Démarrer. Les entrées grisées sont celles de Windows XP que la
 * simulation ne propose pas (encore).
 */
export const StartMenu: React.FC<StartMenuProps> = ({ triggerRef }) => {
  const { t } = useTranslation();
  const menuRef = useRef<HTMLDivElement>(null);
  const launchApp = useAppsStore((state) => state.launchApp);
  const currentUser = useCurrentUser();
  const userName = currentUser?.name ?? t('startMenu.defaultUser');

  const close = useCallback(() => useStartMenuStore.setState({ isStartMenuVisible: false }), []);

  // ← et → passent d'une colonne à l'autre.
  const switchColumn = () => {
    const lists = [...(menuRef.current?.querySelectorAll<HTMLElement>('[data-column]') ?? [])];
    const other = lists.find((list) => !list.contains(document.activeElement));
    other?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  };

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; target: StartMenuTarget } | null>(null);
  useMenuBehavior(menuRef, { close, triggerRef, onSideways: switchColumn, isSuspended: contextMenu !== null });

  // Les entrées gardées ouvertes sous le menu contextuel, qui prend le focus.
  const heldItems = useRef<Element[]>([]);
  const releaseItems = () => {
    heldItems.current.forEach((item) => item.removeAttribute('data-open'));
    heldItems.current = [];
  };
  useLayoutEffect(() => {
    if (!contextMenu) releaseItems();
  }, [contextMenu]);

  const showMenu: ShowMenu = (event, target) => {
    event.preventDefault();
    event.stopPropagation();
    releaseItems();
    for (let item = (event.target as Element).closest('[role="menuitem"]'); item; item = item.parentElement?.closest('[role="menuitem"]') ?? null) {
      item.setAttribute('data-open', '');
      heldItems.current.push(item);
    }
    let shown = target;
    if (target.kind === 'program' || target.kind === 'listed' || target.kind === 'allPrograms') writeProgramFiles();
    if (target.kind === 'program' || target.kind === 'listed') {
      const { menu, programs } = readPrograms();
      shown = { ...target, node: findProgram([...menu, ...programs], target.node.id) ?? target.node };
    }
    setContextMenu({ x: event.clientX, y: event.clientY, target: shown });
  };

  const root = useFsStore((state) => state.root);
  const items = useStartMenuItemsStore((state) => state.settings);
  const { menu, programs } = useMemo(() => {
    void [root, items, t]; // relit le disque, l'ordre choisi et la langue
    return readPrograms();
  }, [root, items, t]);

  const run = (action: () => void) => () => {
    close();
    action();
  };

  // Entrée de la colonne de droite tenue par une application : le libellé,
  // l'icône et l'application à lancer viennent du registre.
  const renderAppEntry = (slot: StartMenuSlot, primary = false) => {
    const shortcut = getStartMenuShortcut(slot);
    if (!shortcut) return null;

    return (
      <MenuItem
        variant="startSecondary"
        label={t(shortcut.labelKey)}
        icon={shortcut.icon}
        primary={primary}
        onClick={() => launchApp(shortcut.appId, shortcut.args)}
        onContextMenu={(event) => showMenu(event, { kind: 'place', id: slot })}
      />
    );
  };

  /** Internet, courrier ou programme de la colonne de gauche ; rien s'il a quitté le disque. */
  const renderListed = (id: string) => {
    if (id === 'internet' || id === 'mail') {
      const isMail = id === 'mail';
      const appId = isMail ? 'msimn.exe' : 'iexplore.exe';
      if (!isInstalled(appId)) return [];
      return [
        <MenuItem
          key={id}
          variant="startPrimary"
          label={isMail ? t('startMenu.email') : 'Internet'}
          info={isMail ? 'Outlook Express' : 'Internet Explorer'}
          icon={isMail ? OEIcon : IEIcon}
          primary
          onClick={() => launchApp(appId)}
          onContextMenu={(event) => showMenu(event, { kind: 'client', id: id satisfies StartMenuClient })}
        />,
      ];
    }
    const node = findProgram([...menu, ...programs], id);
    if (!node || node.isDisabled) return [];
    const label = { 'taskmgr.exe': t('apps.taskManagerShort'), 'tourstart.exe': t('startMenu.tour') }[id] ?? node.label;
    return [
      <MenuItem key={id} variant="startPrimary" label={label} icon={node.largeIcon} onClick={node.open} onContextMenu={(event) => showMenu(event, { kind: 'listed', node })} />,
    ];
  };
  const pinned = items.pinned.flatMap(renderListed);
  const frequent = items.frequent.filter((id) => !items.pinned.includes(id)).flatMap(renderListed).slice(0, Math.max(0, LEFT_ENTRIES - pinned.length));

  const openSearch = () => launchApp('explorer.exe', { location: { kind: 'search' } } satisfies ExplorerLaunchArgs);
  const command = (label: string, open: () => void) => (event: React.MouseEvent) => showMenu(event, { kind: 'command', label: label.replace('...', ''), open });

  return (
    <MenuCloseContext.Provider value={close}>
      <div
        className={styles.startMenu}
        ref={menuRef}
        data-popup=""
        role="menu"
        tabIndex={-1}
        onContextMenu={(event) => showMenu(event, { kind: 'empty' })}
        // Survoler le menu Démarrer ne prend pas le focus au menu contextuel.
        onMouseOverCapture={(event) => contextMenu && event.stopPropagation()}
      >
        <button type="button" className={styles.startMenuAccount} onClick={run(() => launchApp('nusrmgr.cpl'))}>
          <div className={styles.startMenuAvatar}>
            <Avatar avatar={currentUser?.avatar ?? 'chess'} name={userName} />
          </div>
          <div className={styles.startMenuAccountName}>{userName}</div>
        </button>
        <div className={styles.startMenuLists}>
          <div className={styles.startMenuLeftList} data-column="">
            <div className={styles.startMenuPrograms}>
              {pinned}
              {pinned.length > 0 && <MenuSeparator variant="startPrimary" />}
              {frequent}
            </div>
            <div className={styles.startMenuMore}>
              <MenuSeparator variant="startPrimary" />
              <MenuItem variant="startPrimary" label={t('startMenu.allPrograms')} onContextMenu={(event) => showMenu(event, { kind: 'allPrograms' })}>
                <FloatingMenu variant="startMenu" onContextMenu={ignoreContextMenu}>
                  <ProgramItems id="menu" nodes={menu} showMenu={showMenu} />
                  <MenuSeparator variant="startPrimaryContextual" />
                  <ProgramItems id="programs" nodes={programs} showMenu={showMenu} />
                </FloatingMenu>
              </MenuItem>
            </div>
          </div>
          <div className={styles.startMenuRightList} data-column="">
            {renderAppEntry('my-documents', true)}
            <RecentDocumentsItem />
            {renderAppEntry('my-pictures', true)}
            {renderAppEntry('my-music', true)}
            {renderAppEntry('my-computer', true)}
            <MenuSeparator variant="startSecondary" />
            {renderAppEntry('control-panel')}
            <MenuItem variant="startSecondary" label={t('startMenu.defaultPrograms')} icon={DefaultProgramsIcon} onClick={openDefaultPrograms} onContextMenu={command(t('desktop.menu.open'), openDefaultPrograms)} />
            <MenuItem variant="startSecondary" label={t('startMenu.printers')} icon={PrintersIcon} onClick={() => launchApp('explorer.exe', { location: PRINTERS } satisfies ExplorerLaunchArgs)} onContextMenu={(event) => showMenu(event, { kind: 'place', id: 'printers' })} />
            <MenuSeparator variant="startSecondary" />
            <MenuItem variant="startSecondary" label={t('startMenu.help')} icon={HelpAndSupportIcon} onClick={() => openHelp()} onContextMenu={command(t('startMenu.help'), () => openHelp())} />
            <MenuItem variant="startSecondary" label={t('startMenu.search')} icon={SearchIcon} onClick={openSearch} onContextMenu={command(t('startMenu.search'), openSearch)} />
            <MenuItem variant="startSecondary" label={t('startMenu.run')} icon={RunIcon} onClick={openRunDialog} onContextMenu={command(t('startMenu.run'), openRunDialog)} />
          </div>
        </div>
        <div className={styles.startMenuActions}>
          <button type="button" onClick={run(() => useOverlaysStore.getState().setPowerDialog('logoff'))}>
            <img src={CloseSessionIcon} alt="" /> {t('startMenu.logOff')}
          </button>
          {/* À distance, on quitte l'ordinateur sans l'éteindre. */}
          {isRemoteSession() ? (
            <button type="button" onClick={run(() => void endRemoteSession('disconnected'))}>
              <img src={ShutdownComputerIcon} alt="" /> {t('startMenu.disconnect')}
            </button>
          ) : (
            <button type="button" onClick={run(() => useOverlaysStore.getState().setPowerDialog('shutdown'))}>
              <img src={ShutdownComputerIcon} alt="" /> {t('startMenu.turnOff')}
            </button>
          )}
        </div>
      </div>
      {contextMenu && <StartMenuContextMenu {...contextMenu} onClose={() => setContextMenu(null)} onChoose={close} />}
    </MenuCloseContext.Provider>
  );
};
