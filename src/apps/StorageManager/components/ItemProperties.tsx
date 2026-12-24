import React from 'react';
import styles from './storage.module.scss';

import { formatBytes, formatDiskSize } from '@/apps/Explorer/model';
import { diskDatabase } from '@/common/network/machine';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';
import type { StoredItem } from '../inventory';
import { ItemContent } from './ItemContent';
import { effectOf, itemIcon, useStorageTexts } from './useStorageTexts';

/** « Propriétés » d'un élément : sa fiche, et son contenu en entier. */
export const ItemProperties: React.FC<{ windowId: string; item: StoredItem; onClose: () => void }> = ({ windowId, item, onClose }) => {
  const { t, i18n, machineName, itemName } = useStorageTexts();
  const name = itemName(item);
  const row = (label: string, value: React.ReactNode) => (
    <>
      <dt>{t(`properties.${label}`)}</dt>
      <dd>{value}</dd>
    </>
  );
  return (
    <SheetDialog
      windowId={windowId}
      title={t('properties.title', { name })}
      width={400}
      panelHeight={330}
      hasChanges={false}
      hasNoApply
      onApply={() => undefined}
      onClose={onClose}
      tabs={[
        {
          label: t('properties.general'),
          content: (
            <div className={styles.properties}>
              <div>
                <img src={itemIcon(item)} alt="" />
                <b>{name}</b>
              </div>
              <hr />
              <dl>
                {row('key', item.key)}
                {row('place', item.kind === 'setting' ? 'localStorage' : `IndexedDB > ${diskDatabase(item.machine)} > ${item.kind === 'tree' ? 'disk' : 'contents'}`)}
                {row('machine', machineName(item.machine))}
              </dl>
              <hr />
              <dl>
                {row('size', item.size < 1024 ? formatBytes(item.size) : `${formatDiskSize(item.size)} (${formatBytes(item.size)})`)}
                {row('characters', item.text.length.toLocaleString(i18n.language))}
                {item.kind === 'content' ? row('files', item.files.join('\n') || t('properties.noFile')) : row('entries', item.entries.toLocaleString(i18n.language))}
                {item.kind === 'tree' && row('holds', t('properties.facts', { files: item.facts.files, folders: item.facts.folders, trash: item.facts.trash, media: item.facts.media }))}
              </dl>
              <hr />
              <dl>{row('effect', t(`effect.${effectOf(item)}`))}</dl>
            </div>
          ),
        },
        { label: t('content'), content: <div className={styles.contentPage}><ItemContent item={item} /></div> },
      ]}
    />
  );
};
