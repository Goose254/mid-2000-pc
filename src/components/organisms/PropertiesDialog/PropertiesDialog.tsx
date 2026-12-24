import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './PropertiesDialog.module.scss';

import { useAutoPlayStore, CONTENTS } from '@/apps/Drives/autoPlay';
import { useRecordingStore } from '@/apps/Drives/recording';
import { canRename } from '@/apps/Explorer/items';
import type { ExplorerItem } from '@/apps/Explorer/items';
import type { PropertiesTab } from '@/apps/Explorer/useExplorer';
import {
  canCustomize,
  fileSystemOf,
  FileTextIcon,
  folderLook,
  folderTemplate,
  formatBytes,
  formatDiskSize,
  formatLongDateTime,
  letterOf,
  pickIcon,
} from '@/apps/Explorer/model';
import { fileKind, FolderLook, FsFolderNode, getParentPath, useFsStore } from '@/common/fs';
import { fsErrorMessage, renameEntry } from '@/common/fs/operations';
import { useRecycleBinStore } from '@/common/stores/recycleBinStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import { CustomizePage } from './CustomizePage';
import { AutoPlayDraft, AutoPlayPage, RecordingPage } from './DrivePages';
import { applySharing, canShare, SharingDraft, sharingOf } from './sharing';
import { SharingPage } from './SharingPage';

/** Réglages de l'onglet « Partage », enregistrés avec le reste de la boîte. */
const useSharing = (path: string) => {
  const [initial, setInitial] = useState<SharingDraft>(() => sharingOf(path));
  const [draft, setDraft] = useState(initial);
  const hasChanges = JSON.stringify(draft) !== JSON.stringify(initial);
  /** Rend le message d'erreur, ou `null`. */
  const apply = (): string | null => {
    const failure = hasChanges ? applySharing(path, draft) : null;
    if (failure === null) setInitial(draft);
    return failure;
  };
  return { draft, setDraft, hasChanges, apply };
};

/** Taille d'un bloc du disque : un fichier en occupe un nombre entier. */
const CLUSTER = 4096;

interface PropertiesDialogProps {
  windowId?: string;
  /** Élément décrit, ou la Corbeille elle-même. */
  target: ExplorerItem | 'recycleBin';
  onClose: () => void;
  /** Onglet montré à l'ouverture ; « Général » par défaut. */
  tab?: PropertiesTab;
}

/** Fichiers, dossiers et octets contenus dans un dossier, à toute profondeur. */
const measure = (folder: FsFolderNode): { files: number; folders: number; bytes: number; onDisk: number } =>
  folder.children.reduce(
    (total, child) => {
      if (child.type === 'file') {
        return {
          ...total,
          files: total.files + 1,
          bytes: total.bytes + child.size,
          onDisk: total.onDisk + Math.ceil(child.size / CLUSTER) * CLUSTER,
        };
      }
      const inner = measure(child);
      return {
        files: total.files + inner.files,
        folders: total.folders + inner.folders + 1,
        bytes: total.bytes + inner.bytes,
        onDisk: total.onDisk + inner.onDisk,
      };
    },
    { files: 0, folders: 0, bytes: 0, onDisk: 0 }
  );

const sizeText = (bytes: number): string =>
  bytes < 1024 ? formatBytes(bytes) : `${formatDiskSize(bytes)} (${formatBytes(bytes)})`;

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className={styles.row}>
    <span className={styles.rowLabel}>{label}</span>
    <span className={styles.rowValue}>{children}</span>
  </div>
);

/** Cadre commun : l'onglet « Général », et parfois d'autres. */
const Sheet: React.FC<{
  windowId?: string;
  title: string;
  hasChanges: boolean;
  /** Enregistre ; `false` si c'est impossible, la boîte reste alors ouverte. */
  onApply: () => boolean;
  onClose: () => void;
  /** Onglets qui suivent « Général ». */
  others?: { id: PropertiesTab; label: string; content: React.ReactNode }[];
  tab?: PropertiesTab;
  children: React.ReactNode;
}> = ({ children, others = [], tab, ...sheet }) => {
  const { t } = useTranslation('Explorer');
  return (
    <SheetDialog
      {...sheet}
      width={340}
      panelHeight={others.some(({ id }) => id === 'customize') ? 410 : others.some(({ id }) => id === 'sharing') ? 371 : 354}
      initialTab={1 + others.findIndex(({ id }) => id === tab)}
      tabs={[{ label: t('properties.general'), content: children }, ...others]}
    />
  );
};

/** Camembert « espace utilisé / espace libre » d'un lecteur. */
const DiskPie: React.FC<{ used: number }> = ({ used }) => {
  const angle = used * 2 * Math.PI;
  const x = 60 + 50 * Math.cos(angle);
  const y = 30 + 24 * Math.sin(angle);
  const largeArc = used > 0.5 ? 1 : 0;
  return (
    <svg width="120" height="66" viewBox="0 0 120 66" aria-hidden="true">
      <path d="M10 30 v10 a50 24 0 0 0 100 0 v-10" fill="#9c009c" stroke="#000" strokeWidth="0.6" />
      {/* Tranche visible sur le devant : l'espace utilisé part de la droite, dans le sens des aiguilles. */}
      <path
        d={used >= 0.5 ? 'M10 30 v10 a50 24 0 0 0 100 0 v-10 a50 24 0 0 1 -100 0' : `M110 30 v10 A50 24 0 0 1 ${x} ${y + 10} v-10 A50 24 0 0 0 110 30`}
        fill="#00009c"
      />
      <ellipse cx="60" cy="30" rx="50" ry="24" fill="#ff00ff" stroke="#000" strokeWidth="0.6" />
      <path d={`M60 30 L110 30 A50 24 0 ${largeArc} 1 ${x} ${y} Z`} fill="#0000ff" stroke="#000" strokeWidth="0.6" />
    </svg>
  );
};

const DriveProperties: React.FC<{ windowId?: string; item: ExplorerItem; tab?: PropertiesTab; onClose: () => void }> = ({ windowId, item, tab, onClose }) => {
  const { t } = useTranslation('Explorer');
  const { t: tDrives } = useTranslation('Drives');
  const { t: tCommon } = useTranslation();
  const { totalBytes = 0, freeBytes = 0, drive } = item;
  const autoPlay = useAutoPlayStore();
  const recording = useRecordingStore();
  const [label, setLabel] = useState(drive?.volume ?? '');
  const [actions, setActions] = useState<AutoPlayDraft>(autoPlay.settings);
  const [recordingDraft, setRecordingDraft] = useState(recording.settings);
  const [error, setError] = useState<{ title: string; text: string } | null>(null);
  const isRenamed = canRename(item) && label.trim() !== (drive?.volume ?? '');
  const hasNewActions = CONTENTS.some((content) => actions[content] !== autoPlay.settings[content]);
  const hasNewRecording = JSON.stringify(recordingDraft) !== JSON.stringify(recording.settings);
  const isOptical = drive?.id === 'D';
  const sharing = useSharing('C:\\');
  const apply = (): boolean => {
    if (hasNewActions) autoPlay.change(actions);
    if (hasNewRecording) recording.change(recordingDraft);
    const failure = sharing.apply();
    if (failure) {
      setError({ title: t('sharing.tab'), text: failure });
      return false;
    }
    if (!isRenamed || !drive) return true;
    try {
      useFsStore.getState().setVolumeLabel(letterOf(drive), label.trim());
      return true;
    } catch {
      setError({ title: tCommon('files.renameErrorTitle'), text: t('message.badVolume') });
      return false;
    }
  };
  return (
    <Sheet
      windowId={windowId}
      title={t('properties.title', { name: item.label })}
      hasChanges={isRenamed || hasNewActions || hasNewRecording || sharing.hasChanges}
      onApply={apply}
      onClose={onClose}
      tab={tab}
      others={[
        ...(drive?.id === 'C' ? [{ id: 'sharing' as const, label: t('sharing.tab'), content: <SharingPage path={'C:\\'} draft={sharing.draft} onChange={sharing.setDraft} /> }] : []),
        ...(isOptical || drive?.id === 'E' ? [{ id: 'autoPlay' as const, label: tDrives('autoPlay.tab'), content: <AutoPlayPage draft={actions} onChange={setActions} /> }] : []),
        ...(isOptical ? [{ id: 'recording' as const, label: tDrives('burn.tab'), content: <RecordingPage draft={recordingDraft} onChange={setRecordingDraft} /> }] : []),
      ]}
    >
      <div className={styles.header}>
        <img src={pickIcon(item.icons, 32)} alt="" />
        <Input value={label} readOnly={!canRename(item)} maxLength={32} aria-label={t('column.name')} onChange={({ target }) => setLabel(target.value)} />
      </div>
      <hr />
      <Row label={t('properties.type')}>{item.typeLabel}</Row>
      <Row label={t('properties.fileSystem')}>{drive ? fileSystemOf(drive) : 'RAW'}</Row>
      <hr />
      {[
        { key: 'used', bytes: totalBytes - freeBytes, color: '#0000ff' },
        { key: 'free', bytes: freeBytes, color: '#ff00ff' },
      ].map(({ key, bytes, color }) => (
        <div key={key} className={styles.diskRow}>
          <span className={styles.swatch} style={{ background: color }} />
          <span className={styles.diskLabel}>{t(`properties.${key}`)}</span>
          <span className={styles.diskBytes}>{formatBytes(bytes)}</span>
          <span className={styles.diskSize}>{formatDiskSize(bytes)}</span>
        </div>
      ))}
      <hr />
      <div className={styles.diskRow}>
        <span className={styles.swatch} style={{ border: 0 }} />
        <span className={styles.diskLabel}>{t('properties.capacity')}</span>
        <span className={styles.diskBytes}>{formatBytes(totalBytes)}</span>
        <span className={styles.diskSize}>{formatDiskSize(totalBytes)}</span>
      </div>
      <div className={styles.pie}>
        <DiskPie used={totalBytes ? 1 - freeBytes / totalBytes : 0} />
        <span>{t('properties.drive', { name: drive?.id })}</span>
        {drive?.id === 'C' && (
          <Button onClick={() => void useAppsStore.getState().launchApp('cleanmgr.exe')}>{t('properties.cleanup')}</Button>
        )}
      </div>
      {error && <MessageBox windowId={windowId} title={error.title} icon="error" message={error.text} confirmLabel={tCommon('dialog.ok')} onConfirm={() => setError(null)} />}
    </Sheet>
  );
};

/** Élément de la Corbeille : rien n'y est modifiable. */
const TrashItemProperties: React.FC<{ windowId?: string; item: ExplorerItem; onClose: () => void }> = ({ windowId, item, onClose }) => {
  const { t } = useTranslation('Explorer');
  return (
    <Sheet windowId={windowId} title={t('properties.title', { name: item.label })} hasChanges={false} onApply={() => true} onClose={onClose}>
      <div className={styles.header}>
        <img src={item.icon} alt="" />
        <span>{item.name}</span>
      </div>
      <hr />
      <Row label={t('properties.type')}>{item.typeLabel}</Row>
      <Row label={t('properties.origin')}>{item.origin}</Row>
      {item.kind === 'file' && <Row label={t('properties.size')}>{sizeText(item.size)}</Row>}
      <hr />
      <Row label={t('properties.deleted')}>{formatLongDateTime(item.modifiedAt)}</Row>
    </Sheet>
  );
};

const EntryProperties: React.FC<{ windowId?: string; item: ExplorerItem; path: string; tab?: PropertiesTab; onClose: () => void }> = ({
  windowId,
  item,
  path,
  tab,
  onClose,
}) => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const node = useFsStore((state) => state.node(path));
  const [name, setName] = useState(item.name);
  const [readOnly, setReadOnly] = useState(node?.readOnly ?? false);
  const [hidden, setHidden] = useState(node?.hidden ?? false);
  const [error, setError] = useState<string | null>(null);
  const [look, setLook] = useState<FolderLook>(() => ({ ...folderLook(path), template: folderTemplate(path) }));
  const [isRecursive, setIsRecursive] = useState(false);
  const [initialLook, setInitialLook] = useState(look);
  const sharing = useSharing(path);

  // Supprimé pendant que la boîte est ouverte.
  if (!node) return null;

  const isRenamed = item.editable && name.trim() !== '' && name.trim() !== item.name;
  const hasNewAttributes = readOnly !== (node.readOnly ?? false) || hidden !== (node.hidden ?? false);

  const hasNewLook = look !== initialLook || isRecursive;
  const isCustomizable = node.type === 'folder' && canCustomize(path);
  const isSharable = node.type === 'folder' && canShare(path);

  const apply = (): boolean => {
    try {
      const failure = isSharable ? sharing.apply() : null;
      if (failure) {
        setError(failure);
        return false;
      }
      if (hasNewLook && isCustomizable) {
        useFsStore.getState().setFolderLook(path, look, isRecursive);
        setInitialLook(look);
        setIsRecursive(false);
      }
      if (hasNewAttributes) useFsStore.getState().setAttributes(path, { readOnly, hidden });
      // Le chemin change : la boîte, liée à l'ancien, se ferme.
      if (isRenamed) {
        renameEntry(path, name.trim());
        onClose();
      }
      return true;
    } catch (failure) {
      setError(fsErrorMessage(failure));
      return false;
    }
  };

  const contents = node.type === 'folder' ? measure(node) : null;
  const bytes = node.type === 'file' ? node.size : contents?.bytes ?? 0;
  const onDisk = contents?.onDisk ?? Math.ceil(bytes / CLUSTER) * CLUSTER;
  const isShortcut = fileKind(item.name) === 'shortcut' && node.type === 'file';

  return (
    <>
      <Sheet
        windowId={windowId}
        title={t('properties.title', { name: item.label })}
        hasChanges={isRenamed || hasNewAttributes || hasNewLook || sharing.hasChanges}
        tab={tab}
        others={[
          ...(isSharable ? [{ id: 'sharing' as const, label: t('sharing.tab'), content: <SharingPage path={path} draft={sharing.draft} onChange={sharing.setDraft} /> }] : []),
          ...(isCustomizable
            ? [{
                id: 'customize' as const,
                label: t('customize.tab'),
                content: <CustomizePage windowId={windowId} path={path} look={look} isRecursive={isRecursive} onChange={setLook} onRecursiveChange={setIsRecursive} />,
              }]
            : []),
        ]}
        onApply={apply}
        onClose={onClose}
      >
        <div className={styles.header}>
          <img src={pickIcon(item.icons, 32)} alt="" />
          <Input
            value={item.editable ? name : item.label}
            readOnly={!item.editable}
            aria-label={t('column.name')}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <hr />
        <Row label={t('properties.type')}>{item.typeLabel}</Row>
        {isShortcut && <Row label={t('properties.target')}>{node.type === 'file' && node.content}</Row>}
        {node.type === 'file' && fileKind(item.name) === 'text' && (
          <Row label={t('properties.opensWith')}>
            <span className={styles.program}>
              <img src={FileTextIcon} alt="" />
              {tCommon('apps.notepad')}
            </span>
          </Row>
        )}
        <hr />
        <Row label={t('properties.location')}>{getParentPath(path) ?? path}</Row>
        <Row label={t('properties.size')}>{sizeText(bytes)}</Row>
        <Row label={t('properties.sizeOnDisk')}>{sizeText(onDisk)}</Row>
        {contents && (
          <Row label={t('properties.contains')}>
            {t('properties.files', { count: contents.files })}, {t('properties.folders', { count: contents.folders })}
          </Row>
        )}
        <hr />
        <Row label={t('properties.created')}>{formatLongDateTime(node.createdAt)}</Row>
        {node.type === 'file' && <Row label={t('properties.modified')}>{formatLongDateTime(node.modifiedAt)}</Row>}
        <hr />
        <Row label={t('properties.attributes')}>
          <span className={styles.attributes}>
            <Checkbox
              label={t('properties.readOnly')}
              checked={readOnly}
              onChange={(event) => setReadOnly(event.target.checked)}
            />
            <Checkbox
              label={t('properties.hidden')}
              checked={hidden}
              // Un dossier spécial disparaîtrait des raccourcis qui y mènent.
              disabled={!item.editable}
              onChange={(event) => setHidden(event.target.checked)}
            />
          </span>
        </Row>
      </Sheet>
      {error && (
        <MessageBox
          windowId={windowId}
          title={tCommon('files.renameErrorTitle')}
          icon="error"
          message={error}
          confirmLabel={tCommon('dialog.ok')}
          onConfirm={() => setError(null)}
        />
      )}
    </>
  );
};

const RecycleBinProperties: React.FC<{ windowId?: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const { options, setOptions } = useRecycleBinStore();
  const [draft, setDraft] = useState(options);
  const hasChanges =
    draft.confirmDelete !== options.confirmDelete || draft.bypassRecycleBin !== options.bypassRecycleBin;
  return (
    <Sheet
      windowId={windowId}
      title={t('properties.title', { name: tCommon('places.recycleBin') })}
      hasChanges={hasChanges}
      onApply={() => {
        setOptions(draft);
        return true;
      }}
      onClose={onClose}
    >
      <div className={styles.options}>
        <Checkbox
          label={t('properties.bypassRecycleBin')}
          checked={draft.bypassRecycleBin}
          onChange={(event) => setDraft({ ...draft, bypassRecycleBin: event.target.checked })}
        />
        <Checkbox
          label={t('properties.confirmDelete')}
          checked={draft.confirmDelete}
          onChange={(event) => setDraft({ ...draft, confirmDelete: event.target.checked })}
        />
      </div>
    </Sheet>
  );
};

/** « Propriétés » d'un fichier, d'un dossier, d'un lecteur ou de la Corbeille. */
export const PropertiesDialog: React.FC<PropertiesDialogProps> = ({ target, tab, ...props }) => {
  if (target === 'recycleBin') return <RecycleBinProperties {...props} />;
  if (target.kind === 'drive') return <DriveProperties item={target} tab={tab} {...props} />;
  if (target.path === null) return <TrashItemProperties item={target} {...props} />;
  return <EntryProperties key={target.path} item={target} path={target.path} tab={tab} {...props} />;
};
