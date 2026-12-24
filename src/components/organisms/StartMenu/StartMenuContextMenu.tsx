import i18n from 'i18next';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { COMPUTER, CONTROL_PANEL, ExplorerLaunchArgs, Location, PRINTERS, SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { mapNetworkDrive, noDriveToUnmap, unmapNetworkDrive } from '@/apps/NetworkDrives/launch';
import { START_MENU_PROGRAMS } from '@/apps/Programs/setup/folders';
import { getParentPath } from '@/common/fs';
import { createShortcuts, requestDeletion } from '@/common/fs/operations';
import { useAppsStore } from '@/common/stores/appsStore';
import { isInstalled } from '@/common/stores/componentsStore';
import { OptionalDesktopIcon, useDisplayStore } from '@/common/stores/displayStore';
import { useFileClipboardStore } from '@/common/stores/fileClipboardStore';
import { useOverlaysStore } from '@/common/stores/overlaysStore';
import { pinItem, setMenuOrder, StartMenuClient, unlistItem, unpinItem, useStartMenuItemsStore } from '@/common/stores/startMenuItemsStore';
import { useStartMenuStore } from '@/common/stores/startMenuStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import { MenuCloseContext } from '@/components/molecules/PopupMenu/menuContext';
import { SendToMenu } from '@/components/organisms/FileMenu/SendToMenu';
import { canShare } from '@/components/organisms/PropertiesDialog/sharing';
import type { ProgramNode } from './programTree';

export type StartMenuPlace = 'my-documents' | 'my-pictures' | 'my-music' | 'my-computer' | 'control-panel' | 'printers';

/** Ce que vise le clic droit. */
export type StartMenuTarget =
  /** Entrée de « Tous les programmes » : `menu` et `siblings` disent où elle est rangée. */
  | { kind: 'program'; node: ProgramNode; menu: string; siblings: ProgramNode[] }
  /** Programme épinglé ou fréquent. */
  | { kind: 'listed'; node: ProgramNode }
  | { kind: 'client'; id: StartMenuClient }
  | { kind: 'allPrograms' }
  | { kind: 'place'; id: StartMenuPlace }
  /** Aide, Rechercher, Exécuter : une seule commande, à leur nom. */
  | { kind: 'command'; label: string; open: () => void }
  | { kind: 'empty' };

const explore = (location: Location, showTree = false): void =>
  void useAppsStore.getState().launchApp('explorer.exe', { location, showTree } satisfies ExplorerLaunchArgs);

const { setDialog } = useStartMenuStore.getState();

const showError = (text: string | null): void => {
  if (text) setDialog({ kind: 'message', title: i18n.t('common:files.pasteErrorTitle'), text, icon: 'error' });
};

/** Ouvrir, Explorer et, pour un vrai dossier, Rechercher. */
const FolderItems: React.FC<{ location: Location }> = ({ location }) => {
  const { t } = useTranslation('Explorer');
  const folder = location.kind === 'folder' ? location.path : location.kind === 'computer' ? 'C:\\' : null;
  return (
    <>
      <MenuItem label={t('menu.file.open')} primary onClick={() => explore(location)} />
      <MenuItem label={t('menu.file.explore')} onClick={() => explore(location, true)} />
      {folder && <MenuItem label={t('menu.file.search')} onClick={() => explore({ kind: 'search', folder })} />}
    </>
  );
};

const ShareItem: React.FC<{ path: string }> = ({ path }) => {
  const { t } = useTranslation('Explorer');
  if (!canShare(path)) return null;
  return (
    <>
      <MenuSeparator />
      <MenuItem label={t('menu.file.share')} onClick={() => setDialog({ kind: 'properties', path, tab: 'sharing' })} />
    </>
  );
};

/** « Exécuter en tant que... » et l'épinglage : pour un programme seulement. */
const ProgramCommands: React.FC<{ node: ProgramNode }> = ({ node }) => {
  const { t } = useTranslation('common', { keyPrefix: 'startMenu.context' });
  const isPinned = useStartMenuItemsStore((state) => state.settings.pinned.includes(node.id));
  if (!/\.exe$/i.test(node.target)) return null;
  return (
    <>
      <MenuItem label={t('runAs')} disabled={node.isDisabled} onClick={() => setDialog({ kind: 'runAs', open: node.open })} />
      <MenuItem label={t(isPinned ? 'unpin' : 'pin')} onClick={() => (isPinned ? unpinItem : pinItem)(node.id)} />
    </>
  );
};

const ProgramMenu: React.FC<Extract<StartMenuTarget, { kind: 'program' | 'listed' }>> = (target) => {
  const { t, i18n } = useTranslation('Explorer');
  const { t: tMenu } = useTranslation('common', { keyPrefix: 'startMenu.context' });
  const { node } = target;
  const { path } = node;
  const isListed = target.kind === 'listed';
  // « Démarrage » appartient à Windows : ni coupé, ni renommé, ni supprimé.
  const isMovable = path !== null && path.toLowerCase() !== SPECIAL_PATHS.startup.toLowerCase();
  const setClipboard = (op: 'cut' | 'copy') => path && useFileClipboardStore.getState().setClipboard({ paths: [path], op });

  const sort = () => {
    if (target.kind !== 'program') return;
    const sorted = [...target.siblings].sort(
      (a, b) => Number(!a.children) - Number(!b.children) || a.label.localeCompare(b.label, i18n.language, { sensitivity: 'base', numeric: true })
    );
    setMenuOrder(target.menu, sorted.map(({ id }) => id));
  };

  return (
    <>
      {node.children ? (
        path && <FolderItems location={{ kind: 'folder', path }} />
      ) : (
        <>
          <MenuItem label={t('menu.file.open')} primary disabled={node.isDisabled} onClick={node.open} />
          <ProgramCommands node={node} />
        </>
      )}
      {node.children && path && <ShareItem path={path} />}
      {path && (
        <>
          <MenuSeparator />
          <SendToMenu paths={[path]} onDone={showError} />
          <MenuSeparator />
          {!isListed && isMovable && <MenuItem label={t('menu.edit.cut')} onClick={() => setClipboard('cut')} />}
          <MenuItem label={t('menu.edit.copy')} onClick={() => setClipboard('copy')} />
        </>
      )}
      <MenuSeparator />
      {isListed && <MenuItem label={tMenu('unlist')} onClick={() => unlistItem(node.id)} />}
      {!isListed && path && <MenuItem label={t('menu.file.shortcut')} onClick={() => showError(createShortcuts([path], getParentPath(path) ?? path))} />}
      {!isListed && isMovable && (
        <MenuItem
          label={t('menu.file.delete')}
          onClick={() => requestDeletion([path], false, (question) => setDialog({ kind: 'message', ...question }), () => undefined)}
        />
      )}
      {isMovable && <MenuItem label={t('menu.file.rename')} onClick={() => setDialog({ kind: 'rename', path })} />}
      {!isListed && (
        <>
          <MenuSeparator />
          <MenuItem label={tMenu('sortByName')} onClick={sort} />
        </>
      )}
      {path && (
        <>
          <MenuSeparator />
          <MenuItem label={t('menu.file.properties')} onClick={() => setDialog({ kind: 'properties', path })} />
        </>
      )}
    </>
  );
};

/** Internet et le courrier : leurs commandes sont inscrites au Registre par shell32. */
const ClientMenu: React.FC<{ id: StartMenuClient }> = ({ id }) => {
  const { t } = useTranslation('common', { keyPrefix: 'startMenu' });
  const { launchApp } = useAppsStore.getState();
  return (
    <>
      <MenuItem label={t(`context.${id}`)} primary onClick={() => void launchApp(id === 'mail' ? 'msimn.exe' : 'iexplore.exe')} />
      <MenuItem label={t('context.internetProperties')} onClick={() => void launchApp('inetcpl.cpl')} />
      <MenuSeparator />
      <MenuItem
        label={t('context.unlist')}
        onClick={() => {
          unlistItem(id);
          setDialog({ kind: 'message', title: t('title'), text: t('restoreClient'), icon: 'info' });
        }}
      />
    </>
  );
};

/** « Afficher sur le Bureau », coché si l'icône y est. */
const ShowOnDesktopItem: React.FC<{ id: OptionalDesktopIcon }> = ({ id }) => {
  const { t } = useTranslation('common', { keyPrefix: 'startMenu.context' });
  const { settings, change } = useDisplayStore();
  const isShown = settings.desktopIcons.includes(id);
  return (
    <MenuItem
      label={t('showOnDesktop')}
      mark={isShown && 'check'}
      onClick={() => change({ desktopIcons: isShown ? settings.desktopIcons.filter((other) => other !== id) : [...settings.desktopIcons, id] })}
    />
  );
};

const DocumentsMenu: React.FC<{ path: string; isRoot: boolean }> = ({ path, isRoot }) => {
  const { t } = useTranslation('Explorer');
  return (
    <>
      <FolderItems location={{ kind: 'folder', path }} />
      <ShareItem path={path} />
      <MenuSeparator />
      <SendToMenu paths={[path]} onDone={showError} />
      <MenuSeparator />
      <MenuItem label={t('menu.edit.copy')} onClick={() => useFileClipboardStore.getState().setClipboard({ paths: [path], op: 'copy' })} />
      <MenuSeparator />
      {isRoot && <ShowOnDesktopItem id="my-documents" />}
      {isRoot && <MenuSeparator />}
      <MenuItem label={t('menu.file.properties')} onClick={() => setDialog({ kind: 'properties', path })} />
    </>
  );
};

const ComputerMenu: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tMenu } = useTranslation('common', { keyPrefix: 'startMenu.context' });
  const { launchApp } = useAppsStore.getState();
  const unmap = () =>
    noDriveToUnmap() ? setDialog({ kind: 'message', title: t('network.unmapTitle'), text: t('network.nothingMapped'), icon: 'info' }) : unmapNetworkDrive();
  return (
    <>
      <FolderItems location={COMPUTER} />
      <MenuItem label={tMenu('manage')} onClick={() => void launchApp('compmgmt.msc')} />
      <MenuSeparator />
      <MenuItem label={t('menu.tools.mapDrive')} onClick={() => mapNetworkDrive()} />
      <MenuItem label={t('menu.tools.unmapDrive')} onClick={unmap} />
      <MenuSeparator />
      <ShowOnDesktopItem id="my-computer" />
      <MenuSeparator />
      <MenuItem label={t('menu.file.properties')} onClick={() => void launchApp('sysdm.cpl')} />
    </>
  );
};

const PlaceMenu: React.FC<{ id: StartMenuPlace }> = ({ id }) => {
  const { t } = useTranslation('common', { keyPrefix: 'startMenu.context' });
  switch (id) {
    case 'my-documents':
      return <DocumentsMenu path={SPECIAL_PATHS.myDocuments} isRoot />;
    case 'my-pictures':
      return <DocumentsMenu path={SPECIAL_PATHS.myPictures} isRoot={false} />;
    case 'my-music':
      return <DocumentsMenu path={SPECIAL_PATHS.myMusic} isRoot={false} />;
    case 'my-computer':
      return <ComputerMenu />;
    case 'control-panel':
      return <FolderItems location={CONTROL_PANEL} />;
    case 'printers':
      return (
        <>
          <FolderItems location={PRINTERS} />
          <MenuSeparator />
          <MenuItem label={t('addPrinter')} disabled={!isInstalled('prnwiz.exe')} onClick={() => void useAppsStore.getState().launchApp('prnwiz.exe')} />
        </>
      );
  }
};

const Items: React.FC<{ target: StartMenuTarget }> = ({ target }) => {
  const { t } = useTranslation('common', { keyPrefix: 'startMenu.context' });
  const properties = <MenuItem label={t('properties')} onClick={() => useOverlaysStore.getState().setShowsTaskbarProperties(true)} />;
  switch (target.kind) {
    case 'program':
    case 'listed':
      return <ProgramMenu {...target} />;
    case 'client':
      return <ClientMenu id={target.id} />;
    case 'allPrograms':
      return (
        <>
          <FolderItems location={{ kind: 'folder', path: START_MENU_PROGRAMS }} />
          <MenuSeparator />
          {properties}
        </>
      );
    case 'place':
      return <PlaceMenu id={target.id} />;
    case 'command':
      return <MenuItem label={target.label} primary onClick={target.open} />;
    case 'empty':
      return properties;
  }
};

interface StartMenuContextMenuProps {
  x: number;
  y: number;
  target: StartMenuTarget;
  /** Referme ce menu seulement. */
  onClose: () => void;
  /** Une commande est choisie : le menu Démarrer se referme aussi. */
  onChoose: () => void;
}

/** Menu contextuel (clic droit) d'un élément du menu Démarrer. */
export const StartMenuContextMenu: React.FC<StartMenuContextMenuProps> = ({ x, y, target, onClose, onChoose }) => (
  <ContextMenu x={x} y={y} onClose={onClose}>
    <MenuCloseContext.Provider value={onChoose}>
      <Items target={target} />
    </MenuCloseContext.Provider>
  </ContextMenu>
);
