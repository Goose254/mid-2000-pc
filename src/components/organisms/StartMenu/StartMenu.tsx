import React, { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './StartMenu.module.scss';

import { WEB_SITES } from '@/common/constants/webSites';
import { isInstalled } from '@/common/stores/componentsStore';
import { isRemoteSession } from '@/common/network/link';
import { endRemoteSession } from '@/common/network/session';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { ACCESSORY_FOLDERS, getAppById, getProgramShortcuts, getStartMenuShortcut, ProgramFolder, StartMenuSlot } from '@/apps/registry';
import type { AddRemoveLaunchArgs } from '@/apps/AddRemovePrograms/components/MainWindow';
import { ExplorerLaunchArgs, PRINTERS, SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { fileIconSet, pickIcon } from '@/apps/Explorer/model';
import { openPath } from '@/apps/openPath';
import { getBaseName, useFsStore } from '@/common/fs';
import { useRecentDocumentsStore } from '@/common/stores/recentDocumentsStore';
import { Avatar } from '@/components/atoms/Avatar/Avatar';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import { InstalledPrograms } from './InstalledPrograms';
import { MenuCloseContext } from '@/components/molecules/PopupMenu/menuContext';
import { useMenuBehavior } from '@/components/molecules/PopupMenu/useMenuBehavior';
import { openRunDialog } from '@/components/organisms/RunDialog/openRunDialog';

import CloseSessionIcon from '@/assets/icons/log-off.svg';
import ShutdownComputerIcon from '@/assets/icons/shut-down.svg';
import IEIcon from '@/assets/icons/internet-explorer.svg';
import OEIcon from '@/assets/icons/outlook-express.svg';
import WMPIcon from '@/assets/icons/media-player-setup.svg';
import TourIcon from '@/assets/icons/tour.svg';

import MyRecentDocumentsIcon from '@/assets/icons/recent-documents.svg';
import DefaultProgramsIcon from '@/assets/icons/default-programs.svg';
import PrintersIcon from '@/assets/icons/printers.svg';
import HelpAndSupportIcon from '@/assets/icons/help.svg';
import SearchIcon from '@/assets/icons/search.svg';
import RunIcon from '@/assets/icons/run.svg';

import WindowsActivationIcon from '@/assets/icons/activation.svg';
import WindowsCatalogIcon from '@/assets/icons/windows-catalog.svg';
import WindowsUpdateIcon from '@/assets/icons/windows-update.svg';

import MessengerIcon from '@/assets/icons/messenger.svg';
import ProgramFolderIcon from '@/assets/icons/program-folder.svg';
import WMPSmallIcon from '@/assets/icons/media-player.svg';
import MSNIcon from '@/assets/icons/msn.svg';
import WMMIcon from '@/assets/icons/movie-maker.svg';

/** Programmes de la colonne de gauche, sous Internet et le courrier. */
const FREQUENT_APPS = ['notepad.exe', 'calc.exe', 'winmine.exe', 'taskmgr.exe'];

/** « Mes documents récents » : les documents qui existent encore. */
const RecentDocumentsItem: React.FC = () => {
  const { t } = useTranslation();
  const { paths, clear } = useRecentDocumentsStore();
  const fs = useFsStore.getState();
  const documents = paths.filter((path) => fs.exists(path));
  return (
    <MenuItem variant="startSecondary" label={t('startMenu.recentDocuments')} icon={MyRecentDocumentsIcon} primary>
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

/** « Démarrage » : ce que Windows ouvre avec la session. */
const StartupItem: React.FC = () => {
  const { t } = useTranslation();
  const fs = useFsStore.getState();
  const entries = fs.exists(SPECIAL_PATHS.startup) ? fs.readDir(SPECIAL_PATHS.startup) : [];
  return (
    <MenuItem label={t('startMenu.startup')} icon={ProgramFolderIcon}>
      <FloatingMenu variant="startMenu">
        {entries.length === 0 && <MenuItem label={t('startMenu.recentEmpty')} disabled />}
        {entries.map(({ name, path, type }) => (
          <MenuItem key={path} label={name.replace(/\.lnk$/i, '')} icon={type === 'folder' ? ProgramFolderIcon : pickIcon(fileIconSet(path), 16)} onClick={() => openPath(path)} />
        ))}
      </FloatingMenu>
    </MenuItem>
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

  useMenuBehavior(menuRef, { close, triggerRef, onSideways: switchColumn });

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
      />
    );
  };

  /** Entrée d'un programme de Windows, grisée s'il est désinstallé ou absent de la simulation. */
  const renderProgram = (appId: string, icon: string) => {
    const app = getAppById(appId);
    return (
      <MenuItem
        label={app ? t(app.nameKey) : appId}
        icon={icon}
        disabled={!app || !isInstalled(appId)}
        onClick={() => launchApp(appId)}
      />
    );
  };

  const hasBrowser = isInstalled('iexplore.exe');
  const openDefaults = () => launchApp('appwiz.cpl', { pane: 'defaults' } satisfies AddRemoveLaunchArgs);

  const renderProgramFolder = (folder: ProgramFolder) => {
    const shortcuts = getProgramShortcuts(folder).filter(({ appId }) => isInstalled(appId));
    const subfolders = folder === 'accessories' ? ACCESSORY_FOLDERS : [];
    return (
      <MenuItem key={folder} label={t(`startMenu.${folder}`)} icon={ProgramFolderIcon}>
        <FloatingMenu variant="startMenu">
          {subfolders.map(renderProgramFolder)}
          {shortcuts.length === 0 && subfolders.length === 0 && <MenuItem label={t('startMenu.recentEmpty')} disabled />}
          {shortcuts.map((shortcut) => (
            <MenuItem key={shortcut.id} label={t(shortcut.labelKey)} icon={shortcut.icon} onClick={() => launchApp(shortcut.appId)} />
          ))}
        </FloatingMenu>
      </MenuItem>
    );
  };

  return (
    <MenuCloseContext.Provider value={close}>
      <div className={styles.startMenu} ref={menuRef} data-popup="" role="menu" tabIndex={-1}>
        <button type="button" className={styles.startMenuAccount} onClick={run(() => launchApp('nusrmgr.cpl'))}>
          <div className={styles.startMenuAvatar}>
            <Avatar avatar={currentUser?.avatar ?? 'chess'} name={userName} />
          </div>
          <div className={styles.startMenuAccountName}>{userName}</div>
        </button>
        <div className={styles.startMenuLists}>
          <div className={styles.startMenuLeftList} data-column="">
            <div className={styles.startMenuPrograms}>
              {hasBrowser && <MenuItem variant="startPrimary" label="Internet" info="Internet Explorer" icon={IEIcon} primary onClick={() => launchApp('iexplore.exe')} />}
              {isInstalled('msimn.exe') && <MenuItem variant="startPrimary" label={t('startMenu.email')} info="Outlook Express" icon={OEIcon} primary onClick={() => launchApp('msimn.exe')} />}
              <MenuSeparator variant="startPrimary" />
              {FREQUENT_APPS.filter(isInstalled).map(getAppById).map(
                (app) =>
                  app && (
                    <MenuItem
                      key={app.id}
                      variant="startPrimary"
                      label={t(app.id === 'taskmgr.exe' ? 'apps.taskManagerShort' : app.nameKey)}
                      icon={app.icons.medium}
                      onClick={() => launchApp(app.id)}
                    />
                  )
              )}
              {isInstalled('wmplayer.exe') && (
                <MenuItem variant="startPrimary" label={t('apps.mediaPlayer')} icon={WMPIcon} onClick={() => launchApp('wmplayer.exe')} />
              )}
              <MenuItem variant="startPrimary" label={t('startMenu.tour')} icon={TourIcon} onClick={() => launchApp('tourstart.exe')} />
            </div>
            <div className={styles.startMenuMore}>
              <MenuSeparator variant="startPrimary" />
              <MenuItem variant="startPrimary" label={t('startMenu.allPrograms')}>
                <FloatingMenu variant="startMenu">
                  <MenuItem label={t('startMenu.activation')} icon={WindowsActivationIcon} onClick={() => launchApp('msoobe.exe')} />
                  <MenuItem label={t('startMenu.catalog')} icon={WindowsCatalogIcon} disabled={!hasBrowser} onClick={() => openPath(WEB_SITES.catalog)} />
                  <MenuItem label={t('startMenu.defaultPrograms')} icon={DefaultProgramsIcon} onClick={openDefaults} />
                  <MenuItem label="Windows Update" icon={WindowsUpdateIcon} disabled={!hasBrowser} onClick={() => openPath(WEB_SITES.windowsUpdate)} />
                  <MenuSeparator variant="startPrimaryContextual" />
                  {renderProgramFolder('accessories')}
                  {renderProgramFolder('games')}
                  <StartupItem />
                  <InstalledPrograms />
                  {renderProgram('iexplore.exe', IEIcon)}
                  {renderProgram('wmplayer.exe', WMPSmallIcon)}
                  {renderProgram('msimn.exe', OEIcon)}
                  {renderProgram('msmsgs.exe', MessengerIcon)}
                  <MenuItem label="MSN" icon={MSNIcon} disabled={!hasBrowser} onClick={() => openPath(WEB_SITES.msn)} />
                  {renderProgram('moviemk.exe', WMMIcon)}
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
            <MenuItem variant="startSecondary" label={t('startMenu.defaultPrograms')} icon={DefaultProgramsIcon} onClick={openDefaults} />
            <MenuItem variant="startSecondary" label={t('startMenu.printers')} icon={PrintersIcon} onClick={() => launchApp('explorer.exe', { location: PRINTERS } satisfies ExplorerLaunchArgs)} />
            <MenuSeparator variant="startSecondary" />
            <MenuItem variant="startSecondary" label={t('startMenu.help')} icon={HelpAndSupportIcon} onClick={() => openHelp()} />
            <MenuItem variant="startSecondary" label={t('startMenu.search')} icon={SearchIcon} onClick={() => launchApp('explorer.exe', { location: { kind: 'search' } } satisfies ExplorerLaunchArgs)} />
            <MenuItem variant="startSecondary" label={t('startMenu.run')} icon={RunIcon} onClick={openRunDialog} />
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
    </MenuCloseContext.Provider>
  );
};
