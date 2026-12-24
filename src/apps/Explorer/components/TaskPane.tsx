import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './chrome.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import { openPath } from '@/apps/openPath';
import type { MediaPlayerLaunchArgs } from '@/apps/MediaPlayer/main';
import type { PictureViewerLaunchArgs } from '@/apps/PictureViewer/main';
import { getAppById } from '@/apps/registry';
import { WEB_SITES } from '@/common/constants/webSites';
import { askMedium, ejectMedium, openBurnWizard, openFormat } from '@/apps/Drives/actions';
import { fileKind, isRecordable, pendingFiles, useFsStore } from '@/common/fs';
import BurnIcon from '@/assets/icons/cd-burn.png';
import CdIcon from '@/assets/icons/cd-drive.svg';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { useAppsStore } from '@/common/stores/appsStore';
import HelpIcon from '@/assets/icons/help.svg';
import WindowsUpdateIcon from '@/assets/icons/windows-update.svg';
import PictureTaskIcon from '@/assets/icons/image-file.svg';
import CopyIcon from '@/assets/icons/task-copy.png';
import MoveIcon from '@/assets/icons/task-move.png';
import NewFolderIcon from '@/assets/icons/task-new-folder.png';
import RenameIcon from '@/assets/icons/task-rename.png';
import PublishIcon from '@/assets/icons/connection-wizard.svg';
import DeleteIcon from '@/assets/program-icons/WMM2RES.dll_14_424.png';
import PrinterIcon from '@/assets/icons/printers.svg';
import MediaPlayerIcon from '@/assets/icons/media-player.svg';
import ChecklistIcon from '@/assets/icons/task-checklist.png';
import DocumentsIcon from '@/assets/icons/task-documents.png';
import NetworkIcon from '@/assets/icons/task-network.png';
import SoftwareIcon from '@/assets/icons/task-software.png';

import { extractAll } from '@/apps/ShellWizards/launch';
import { unmapDrive } from '@/common/network/shares';
import { canShare } from '@/components/organisms/PropertiesDialog/sharing';
import {
  COMPRESSED_ICONS,
  COMPUTER,
  CONTROL_PANEL,
  ControlPanelIcon,
  driveAt,
  fileSystemOf,
  systemFileSystem,
  FolderIcon,
  folderLocation,
  folderTypeLabel,
  formatDateTime,
  formatDiskSize,
  isArchive,
  isDriveRoot,
  isMusicFolder,
  isPictureFolder,
  letterOf,
  networkLetterOf,
  Location,
  locationIcon,
  locationTitle,
  mediumIcon,
  NETWORK_PLACES,
  MUSIC_ICONS,
  PICS_ICONS,
  RecycleIcon,
  sameLocation,
  SharedFolderIcon,
  SPECIAL_PATHS,
  VirtualDrive,
} from '../model';
import { systemTasks } from '../systemFolders';
import { useExplorer } from '../useExplorer';

interface Task {
  label: string;
  icon: string;
  /** Absent : tâche sans équivalent ici, grisée. */
  onClick?: () => void;
  /** Emplacement où mène la tâche. */
  location?: Location;
}

/** Section repliable du volet des tâches ; `isPrimary` : celle qui est propre à l'emplacement, au titre foncé. */
const Section: React.FC<{ title: string; isPrimary?: boolean; picture?: string; children: React.ReactNode }> = ({
  title,
  isPrimary,
  picture,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <section className={`${styles.taskSection} ${isPrimary ? styles.primary : ''} ${picture ? styles.withPicture : ''}`}>
      <button
        type="button"
        className={styles.taskSectionHeader}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{title}</span>
        <span className={`${styles.collapseButton} ${isOpen ? '' : styles.collapsed}`} />
      </button>
      {picture && <img src={picture} alt="" className={styles.sectionPicture} />}
      {isOpen && children}
    </section>
  );
};

const TaskList: React.FC<{ tasks: Task[] }> = ({ tasks }) => (
  <ul className={styles.taskList}>
    {tasks.map((task) => (
      <li key={task.label}>
        <button type="button" className={styles.taskButton} disabled={!task.onClick} onClick={task.onClick}>
          <img src={task.icon} alt="" />
          <span>{task.label}</span>
        </button>
      </li>
    ))}
  </ul>
);

/** Lance une application du registre ; `undefined` si elle n'existe pas. */
const launcher = (appId: string): (() => void) | undefined =>
  getAppById(appId) && (() => void useAppsStore.getState().launchApp(appId));

/** Volet bleu des tâches : actions selon la sélection, autres emplacements, détails. */
export const TaskPane: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const { t: tTrash } = useTranslation('common', { keyPrefix: 'explorer.recycleBin' });
  const explorer = useExplorer();
  const { state, selectedItems, navigate, setDialog } = explorer;
  const { location } = state;

  const single = selectedItems.length === 1 ? selectedItems[0] : null;
  const isMultiple = selectedItems.length > 1;

  const withLocation = (list: Task[]): Task[] =>
    list.map((task) => {
      const { location: place } = task;
      return place ? { ...task, onClick: () => navigate(place) } : task;
    });

  /** Poste de travail : ce que l'on fait au lecteur choisi. */
  const driveTasks = (drive?: VirtualDrive): Task[] => {
    if (drive?.target) return [{ label: t('task.disconnect'), icon: drive.icon, onClick: () => unmapDrive(networkLetterOf(drive)) }];
    if (!drive || drive.id === 'C') return [{ label: t('task.insert'), icon: CdIcon, onClick: () => askMedium() }];
    const letter = letterOf(drive);
    return [
      ...(drive.medium ? [{ label: t('task.eject'), icon: drive.icon, onClick: () => ejectMedium(letter) }] : []),
      ...(drive.id === 'E' ? [] : [{ label: t('task.insert'), icon: CdIcon, onClick: () => askMedium(letter) }]),
      ...(drive.medium && drive.id !== 'D' ? [{ label: t('task.format'), icon: drive.icon, onClick: () => openFormat(letter) }] : []),
    ];
  };

  /** CD inscriptible et dossier compressé ont leur propre section, en tête. */
  const containerTasks = (): { title: string; list: Task[]; picture: string } | null => {
    if (location.kind !== 'folder') return null;
    const { path } = location;
    const archive = isArchive(path) ? path : single?.kind === 'folder' && single.path && isArchive(single.path) ? single.path : null;
    if (archive) {
      return { title: t('task.archive'), picture: COMPRESSED_ICONS[32], list: [{ label: t('task.extract'), icon: COMPRESSED_ICONS[16], onClick: () => extractAll(archive) }] };
    }
    const medium = isDriveRoot(path) ? driveAt(path)?.medium : undefined;
    if (!medium || !isRecordable(medium)) return null;
    const hasPending = pendingFiles(medium).length > 0;
    const discard = () =>
      explorer.setMessage({ title: t('task.discard'), text: t('task.discardQuestion'), icon: 'warning', onConfirm: () => useFsStore.getState().discardPending() });
    return {
      title: t('task.burning'),
      picture: mediumIcon(medium),
      list: [
        { label: t('task.burn'), icon: BurnIcon, onClick: hasPending ? () => openBurnWizard() : undefined },
        { label: t('task.discard'), icon: DeleteIcon, onClick: hasPending ? discard : undefined },
        ...(medium.kind === 'cdrw' ? [{ label: t('task.erase'), icon: mediumIcon(medium), onClick: medium.root?.children.length ? () => openBurnWizard({ erase: true }) : undefined }] : []),
      ],
    };
  };

  const tasks = (): { title: string; list: Task[]; picture?: string } => {
    if (location.kind === 'control') {
      const { options } = explorer;
      return {
        title: tCommon('apps.controlPanel'),
        picture: ControlPanelIcon,
        list: [
          {
            label: t(options.classicControlPanel ? 'controlPanel.toCategories' : 'controlPanel.toClassic'),
            icon: ControlPanelIcon,
            onClick: () => {
              navigate(CONTROL_PANEL);
              useFolderOptionsStore.getState().setOptions({ ...options, classicControlPanel: !options.classicControlPanel });
            },
          },
        ],
      };
    }
    if (location.kind === 'system') {
      const commands = withLocation([...systemTasks(location.place), ...(single?.commands ?? [])]);
      return { title: t(`system.${location.place}.tasks`), list: commands, picture: locationIcon(location, 32) };
    }
    if (location.kind === 'host') {
      return { title: t('system.networkPlaces.tasks'), list: withLocation([...systemTasks('networkPlaces'), ...(single?.commands ?? [])]), picture: locationIcon(NETWORK_PLACES, 32) };
    }
    if (location.kind === 'trash') {
      const restore: Task = isMultiple
        ? { label: tTrash('restoreSelected'), icon: RecycleIcon, onClick: () => explorer.restoreFromTrash('selection') }
        : single
          ? { label: tTrash('restoreThis'), icon: RecycleIcon, onClick: () => explorer.restoreFromTrash('selection') }
          : { label: tTrash('restoreAll'), icon: RecycleIcon, onClick: () => explorer.restoreFromTrash('all') };
      // Vide, la Corbeille n'a rien à proposer.
      if (explorer.trashCount === 0) return { title: '', list: [] };
      return {
        title: tTrash('tasksTitle'),
        picture: RecycleIcon,
        list: [
          { label: tTrash('empty'), icon: RecycleIcon, onClick: explorer.emptyTrash },
          restore,
        ],
      };
    }
    if (location.kind === 'computer') {
      return {
        title: t('task.system'),
        list: [
          { label: t('task.systemInfo'), icon: ChecklistIcon, onClick: launcher('sysdm.cpl') },
          { label: t('task.addRemove'), icon: SoftwareIcon, onClick: launcher('appwiz.cpl') },
          { label: t('task.changeSetting'), icon: ControlPanelIcon, onClick: () => navigate(CONTROL_PANEL) },
          ...driveTasks(single?.drive),
        ],
      };
    }

    const title = t('task.files');
    if (selectedItems.length > 0) {
      const target = isMultiple ? 'items' : single?.kind === 'folder' ? 'folder' : 'file';
      const isEditable = selectedItems.every((item) => item.editable);
      return {
        title,
        list: [
          ...(single
            ? [{
                label: t(`task.rename.${target}`),
                icon: RenameIcon,
                onClick: isEditable ? () => explorer.beginRename(single.key) : undefined,
              }]
            : []),
          {
            label: t(`task.move.${target}`),
            icon: MoveIcon,
            onClick: isEditable ? () => setDialog({ kind: 'transfer', op: 'move' }) : undefined,
          },
          { label: t(`task.copy.${target}`), icon: CopyIcon, onClick: () => setDialog({ kind: 'transfer', op: 'copy' }) },
          { label: t(`task.publish.${target}`), icon: PublishIcon },
          ...(single?.kind === 'folder' && single.path && canShare(single.path)
            ? [{ label: t('task.share'), icon: SharedFolderIcon, onClick: () => setDialog({ kind: 'properties', item: single, tab: 'sharing' }) }]
            : []),
          { label: t(`task.delete.${target}`), icon: DeleteIcon, onClick: isEditable ? () => explorer.deleteSelection() : undefined },
        ],
      };
    }
    return {
      title,
      list: [
        { label: t('task.newFolder'), icon: NewFolderIcon, onClick: () => explorer.create('folder') },
        { label: t('task.publish.folder'), icon: PublishIcon },
        {
          label: t('task.share'),
          icon: SharedFolderIcon,
          onClick: explorer.currentFolderPath && canShare(explorer.currentFolderPath) ? () => setDialog({ kind: 'properties', item: null, tab: 'sharing' }) : undefined,
        },
      ],
    };
  };

  /** Images et musique ont leur propre section, avant celle des fichiers. */
  const mediaTasks = (): { title: string; list: Task[]; picture: string } | null => {
    if (location.kind !== 'folder') return null;
    const isPictures = isPictureFolder(location.path);
    if (!isPictures && !isMusicFolder(location.path)) return null;
    const { launchApp } = useAppsStore.getState();
    const isMedia = (path: string) => fileKind(path) === (isPictures ? 'image' : 'audio');
    const selected = selectedItems.flatMap(({ path }) => (path && isMedia(path) ? [path] : []));
    const paths = selected.length > 0 ? selected : explorer.items.flatMap(({ path }) => (path && isMedia(path) ? [path] : []));
    const hasMedia = paths.length > 0;
    if (isPictures) {
      const slideshow = () => void launchApp('shimgvw.dll', { path: paths[0], slideshow: true } satisfies PictureViewerLaunchArgs);
      return {
        title: t('task.pictures'),
        picture: PICS_ICONS[32],
        list: [
          { label: t('task.slideshow'), icon: PictureTaskIcon, onClick: hasMedia ? slideshow : undefined },
          { label: t('task.orderPrints'), icon: PublishIcon },
          { label: t('task.printPictures'), icon: PrinterIcon },
        ],
      };
    }
    const playAll = () => void launchApp('wmplayer.exe', { paths } satisfies MediaPlayerLaunchArgs);
    return {
      title: t('task.music'),
      picture: MUSIC_ICONS[32],
      list: [
        { label: t(selected.length > 0 ? 'task.playSelection' : 'task.playAll'), icon: MediaPlayerIcon, onClick: hasMedia ? playAll : undefined },
        { label: t('task.buyMusic'), icon: PublishIcon },
      ],
    };
  };
  const media = containerTasks() ?? mediaTasks();

  // Le dossier parent, puis les emplacements habituels, sans celui où on est.
  const places: Location[] = [];
  const addPlace = (place: Location | null) => {
    if (place && ![...places, location].some((known) => sameLocation(known, place))) places.push(place);
  };
  const network: Task = { label: t('task.network'), icon: NetworkIcon, onClick: () => navigate(NETWORK_PLACES) };
  if (location.kind !== 'computer') {
    if (location.kind !== 'trash') addPlace(explorer.parent);
    addPlace(folderLocation(SPECIAL_PATHS.desktop));
  }
  addPlace(folderLocation(SPECIAL_PATHS.myDocuments));
  if (location.kind !== 'trash') addPlace(folderLocation(SPECIAL_PATHS.sharedDocuments));
  addPlace(COMPUTER);
  const otherPlaces: Task[] = places.map((place) => ({
    label: locationTitle(place),
    icon: place.kind === 'folder' && place.path === SPECIAL_PATHS.myDocuments ? DocumentsIcon : location.kind === 'computer' && place.kind === 'folder' ? FolderIcon : locationIcon(place),
    onClick: () => navigate(place),
  }));
  if (location.kind === 'computer') {
    otherPlaces.unshift(network);
    otherPlaces.push({ label: tCommon('apps.controlPanel'), icon: ControlPanelIcon, onClick: () => navigate(CONTROL_PANEL) });
  } else if (![...places, location].some((place) => sameLocation(place, NETWORK_PLACES))) {
    otherPlaces.push(network);
  }

  const { title, list, picture } = tasks();
  return (
    <div className={styles.taskPane}>
      {media && (
        <Section title={media.title} picture={media.picture} isPrimary>
          <TaskList tasks={media.list} />
        </Section>
      )}
      {list.length > 0 && <Section title={title} picture={picture} isPrimary={picture !== undefined}>
        <TaskList tasks={list} />
      </Section>}
      {location.kind === 'control' ? (
        <Section title={t('controlPanel.seeAlso')}>
          <TaskList
            tasks={[
              { label: t('controlPanel.update'), icon: WindowsUpdateIcon, onClick: () => openPath(WEB_SITES.windowsUpdate) },
              { label: t('controlPanel.help'), icon: HelpIcon, onClick: () => openHelp() },
            ]}
          />
        </Section>
      ) : (
        <>
          <Section title={t('task.otherPlaces')}>
            <TaskList tasks={otherPlaces} />
          </Section>
          <Section title={t('task.details')}>
            <Details />
          </Section>
        </>
      )}
    </div>
  );
};

/** Bloc « Détails » : l'élément sélectionné, ou l'emplacement courant. */
const Details: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { state, selectedItems } = useExplorer();
  const { location } = state;
  const item = selectedItems.length === 1 ? selectedItems[0] : null;

  let title = locationTitle(location);
  let lines = [location.kind === 'folder' ? folderTypeLabel(location.path) : t(location.kind === 'host' ? 'system.hostType' : 'type.system')];

  if (selectedItems.length > 1) {
    const bytes = selectedItems.reduce((sum, selected) => sum + selected.size, 0);
    title = t('status.selected', { count: selectedItems.length });
    lines = bytes > 0 ? [t('details.totalSize', { value: formatDiskSize(bytes) })] : [];
  } else if (item) {
    title = item.label;
    lines = [item.comment ?? item.typeLabel];
    if (item.freeBytes !== undefined && item.totalBytes !== undefined) {
      lines.push(
        t('details.fileSystem', { value: item.drive ? fileSystemOf(item.drive) : systemFileSystem() }),
        t('details.free', { value: formatDiskSize(item.freeBytes) }),
        t('details.total', { value: formatDiskSize(item.totalBytes) })
      );
    }
    if (item.origin !== undefined) lines.push(t('details.origin', { value: item.origin }));
    if (item.modifiedAt > 0) {
      const key = location.kind === 'trash' ? 'details.deleted' : 'details.modified';
      lines.push(t(key, { value: formatDateTime(item.modifiedAt) }));
    }
    if (item.kind === 'file') lines.push(t('details.size', { value: formatDiskSize(item.size) }));
  }

  return (
    <div className={styles.detailsBlock}>
      <div className={styles.detailsTitle}>{title}</div>
      {lines.map((line) => (
        <div key={line} className={styles.detailsText}>
          {line}
        </div>
      ))}
    </div>
  );
};
