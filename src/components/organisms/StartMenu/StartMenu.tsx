import React, { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './StartMenu.module.scss';

import { WEB_SITES } from '@/common/constants/webSites';
import { isInstalled } from '@/common/stores/componentsStore';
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
import { MenuCloseContext } from '@/components/molecules/PopupMenu/menuContext';
import { useMenuBehavior } from '@/components/molecules/PopupMenu/useMenuBehavior';
import { openRunDialog } from '@/components/organisms/RunDialog/openRunDialog';

import CloseSessionIcon from '@/assets/windows-icons/shell32.dll_14_45-10.png';
import ShutdownComputerIcon from '@/assets/windows-icons/shell32.dll_14_28-10.png';
import IEIcon from '@/assets/program-icons/IEXPLORE.EXE_14_32528-7.png';
import OEIcon from '@/assets/program-icons/msoeres.dll_14_52-7.png';
import WMPIcon from '@/assets/program-icons/setup_wm.exe_14_71-7.png';
import TourIcon from '@/assets/windows-icons/tourstrt.exe_14_100-7.png';

import MyRecentDocumentsIcon from '@/assets/windows-icons/shell32.dll_14_21-9.png';
import DefaultProgramsIcon from '@/assets/windows-icons/moricons.dll_14_114-10.png';
import PrintersIcon from '@/assets/windows-icons/shell32.dll_14_138-9.png';
import HelpAndSupportIcon from '@/assets/windows-icons/shell32.dll_14_263-10.png';
import SearchIcon from '@/assets/windows-icons/shell32.dll_14_23-10.png';
import RunIcon from '@/assets/windows-icons/shell32.dll_14_160-9.png';

import WindowsActivationSmallIcon from '@/assets/windows-icons/migpwd.exe_14_103-6.png';
import WindowsCatalogSmallIcon from '@/assets/windows-icons/moricons.dll_14_108-8.png';
import DefaultProgramsSmallIcon from '@/assets/windows-icons/moricons.dll_14_114-11.png';
import WindowsUpdateSmallIcon from '@/assets/windows-icons/shell32.dll_14_47-8.png';

import MessengerIcon from '@/assets/icons/messenger.svg';
import ProgramFolderSmallIcon from '@/assets/windows-icons/shell32.dll_14_20-8.png';
import IESmallIcon from '@/assets/windows-icons/iexplore.exe_14_32528-8.png';
import WMPSmallIcon from '@/assets/windows-icons/wmplayer.exe_14_IDR_MAINFRAME-8.png';
import OESmallIcon from '@/assets/windows-icons/msoeres.dll_14_52-8.png';
import MSNSmallIcon from '@/assets/windows-icons/shell32.dll_14_239-8.png';
import WMMSmallIcon from '@/assets/windows-icons/wmm2res.dll_14_128-8.png';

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
    <MenuItem label={t('startMenu.startup')} icon={ProgramFolderSmallIcon}>
      <FloatingMenu variant="startMenu">
        {entries.length === 0 && <MenuItem label={t('startMenu.recentEmpty')} disabled />}
        {entries.map(({ name, path, type }) => (
          <MenuItem key={path} label={name.replace(/\.lnk$/i, '')} icon={type === 'folder' ? ProgramFolderSmallIcon : pickIcon(fileIconSet(path), 16)} onClick={() => openPath(path)} />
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
      <MenuItem key={folder} label={t(`startMenu.${folder}`)} icon={ProgramFolderSmallIcon}>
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
            <MenuSeparator variant="startPrimary" />
            <MenuItem variant="startPrimary" label={t('startMenu.allPrograms')}>
              <FloatingMenu variant="startMenu">
                <MenuItem label={t('startMenu.activation')} icon={WindowsActivationSmallIcon} onClick={() => launchApp('msoobe.exe')} />
                <MenuItem label={t('startMenu.catalog')} icon={WindowsCatalogSmallIcon} disabled={!hasBrowser} onClick={() => openPath(WEB_SITES.catalog)} />
                <MenuItem label={t('startMenu.defaultPrograms')} icon={DefaultProgramsSmallIcon} onClick={openDefaults} />
                <MenuItem label="Windows Update" icon={WindowsUpdateSmallIcon} disabled={!hasBrowser} onClick={() => openPath(WEB_SITES.windowsUpdate)} />
                <MenuSeparator variant="startPrimaryContextual" />
                {renderProgramFolder('accessories')}
                {renderProgramFolder('games')}
                <StartupItem />
                {renderProgram('iexplore.exe', IESmallIcon)}
                {renderProgram('wmplayer.exe', WMPSmallIcon)}
                {renderProgram('msimn.exe', OESmallIcon)}
                {renderProgram('msmsgs.exe', MessengerIcon)}
                <MenuItem label="MSN" icon={MSNSmallIcon} disabled={!hasBrowser} onClick={() => openPath(WEB_SITES.msn)} />
                <MenuItem label="Windows Movie Maker" icon={WMMSmallIcon} disabled />
              </FloatingMenu>
            </MenuItem>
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
          <button type="button" onClick={run(() => useOverlaysStore.getState().setPowerDialog('shutdown'))}>
            <img src={ShutdownComputerIcon} alt="" /> {t('startMenu.turnOff')}
          </button>
        </div>
      </div>
    </MenuCloseContext.Provider>
  );
};
