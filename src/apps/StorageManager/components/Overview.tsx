import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './storage.module.scss';

import { formatBytes, formatDiskSize } from '@/apps/Explorer/model';
import { Button } from '@/components/atoms/Button/Button';
import { DiskPie } from '@/components/atoms/DiskPie/DiskPie';
import type { Quota } from '../quota';

/** Caractères que la plupart des navigateurs accordent au `localStorage` d'un site. */
const LOCAL_LIMIT = 5 * 1024 * 1024;

interface OverviewProps {
  quota: Quota;
  /** Caractères rangés dans le `localStorage`, noms des clés compris. */
  localCharacters: number;
  onAskPersistence: () => void;
}

/** Espace utilisé et accordé, comme dans les propriétés d'un disque. */
export const Overview: React.FC<OverviewProps> = ({ quota: { space, isPersisted }, localCharacters, onAskPersistence }) => {
  const { t, i18n } = useTranslation('StorageManager', { keyPrefix: 'overview' });
  const free = space ? Math.max(0, space.granted - space.used) : 0;
  const rows = space
    ? [
        { key: 'used', bytes: space.used, color: '#0000ff' },
        { key: 'free', bytes: free, color: '#ff00ff' },
        { key: 'granted', bytes: space.granted },
      ]
    : [];
  return (
    <div className={styles.overview}>
      {space && (
        <div className={styles.space}>
          <DiskPie used={Math.min(1, space.used / space.granted)} />
          <table>
            <tbody>
              {rows.map(({ key, bytes, color }) => (
                <tr key={key}>
                  <td>{color && <i style={{ background: color }} />}</td>
                  <td>{t(key)}</td>
                  <td>{formatBytes(bytes)}</td>
                  <td>{formatDiskSize(bytes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!space && <p>{t('noEstimate')}</p>}
      <p>{t('local', { used: localCharacters.toLocaleString(i18n.language), limit: LOCAL_LIMIT.toLocaleString(i18n.language) })}</p>
      <div className={styles.persistence}>
        <p>{t(isPersisted === null ? 'persistenceUnknown' : isPersisted ? 'persisted' : 'notPersisted')}</p>
        {isPersisted === false && <Button onClick={onAskPersistence}>{t('ask')}</Button>}
      </div>
    </div>
  );
};
