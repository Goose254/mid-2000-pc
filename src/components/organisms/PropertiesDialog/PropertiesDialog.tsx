import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './PropertiesDialog.module.scss';

import type { ExplorerItem } from '@/apps/Explorer/items';
import {
  FileTextIcon,
  formatBytes,
  formatDiskSize,
  formatLongDateTime,
  pickIcon,
} from '@/apps/Explorer/model';
import { fileKind, FsFolderNode, getParentPath, resolveNode, splitPath, useFsStore } from '@/common/fs';
import { fsErrorMessage, renameEntry } from '@/common/fs/operations';
import { useRecycleBinStore } from '@/common/stores/recycleBinStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { MessageBox } from '@/components/organisms/Dialog/MessageBox';

/** Taille d'un bloc du disque : un fichier en occupe un nombre entier. */
const CLUSTER = 4096;

interface PropertiesDialogProps {
  windowId?: string;
  /** Élément décrit, ou la Corbeille elle-même. */
  target: ExplorerItem | 'recycleBin';
  onClose: () => void;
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

/** Cadre commun : un onglet « Général » et OK, Annuler, Appliquer. */
const Sheet: React.FC<{
  windowId?: string;
  title: string;
  hasChanges: boolean;
  /** Enregistre ; `false` si c'est impossible, la boîte reste alors ouverte. */
  onApply: () => boolean;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ windowId, title, hasChanges, onApply, onClose, children }) => {
  const { t } = useTranslation();
  const accept = () => {
    if (!hasChanges || onApply()) onClose();
  };
  return (
    <Dialog windowId={windowId} title={title} onClose={onClose} onEnter={accept}>
      <div className={styles.sheet}>
        <Tabs>
          <TabList>
            <Tab>{t('Explorer:properties.general')}</Tab>
          </TabList>
          <TabPanel>
            <div className={styles.panel}>{children}</div>
          </TabPanel>
        </Tabs>
        <div className={styles.buttons}>
          <Button data-autofocus="" onClick={accept}>
            {t('dialog.ok')}
          </Button>
          <Button onClick={onClose}>{t('dialog.cancel')}</Button>
          <Button disabled={!hasChanges} onClick={onApply}>
            {t('dialog.apply')}
          </Button>
        </div>
      </div>
    </Dialog>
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

const DriveProperties: React.FC<{ windowId?: string; item: ExplorerItem; onClose: () => void }> = ({ windowId, item, onClose }) => {
  const { t } = useTranslation('Explorer');
  const { totalBytes = 0, freeBytes = 0 } = item;
  return (
    <Sheet windowId={windowId} title={t('properties.title', { name: item.label })} hasChanges={false} onApply={() => true} onClose={onClose}>
      <div className={styles.header}>
        <img src={pickIcon(item.icons, 32)} alt="" />
        <Input value={item.label.replace(/ \(.*$/, '')} readOnly aria-label={t('column.name')} />
      </div>
      <hr />
      <Row label={t('properties.type')}>{item.typeLabel}</Row>
      <Row label={t('properties.fileSystem')}>{totalBytes ? 'NTFS' : 'RAW'}</Row>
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
        <span>{t('properties.drive', { name: item.label.match(/\((.)/)?.[1] })}</span>
      </div>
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

const EntryProperties: React.FC<{ windowId?: string; item: ExplorerItem; path: string; onClose: () => void }> = ({
  windowId,
  item,
  path,
  onClose,
}) => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const node = useFsStore((state) => resolveNode(state.root, splitPath(path).segments));
  const [name, setName] = useState(item.name);
  const [readOnly, setReadOnly] = useState(node?.readOnly ?? false);
  const [hidden, setHidden] = useState(node?.hidden ?? false);
  const [error, setError] = useState<string | null>(null);

  // Supprimé pendant que la boîte est ouverte.
  if (!node) return null;

  const isRenamed = item.editable && name.trim() !== '' && name.trim() !== item.name;
  const hasNewAttributes = readOnly !== (node.readOnly ?? false) || hidden !== (node.hidden ?? false);

  const apply = (): boolean => {
    try {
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
        hasChanges={isRenamed || hasNewAttributes}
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
export const PropertiesDialog: React.FC<PropertiesDialogProps> = ({ target, ...props }) => {
  if (target === 'recycleBin') return <RecycleBinProperties {...props} />;
  if (target.kind === 'drive') return <DriveProperties item={target} {...props} />;
  if (target.path === null) return <TrashItemProperties item={target} {...props} />;
  return <EntryProperties key={target.path} item={target} path={target.path} {...props} />;
};
