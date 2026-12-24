import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './administration.module.scss';

import { formatDiskSize, LocalDiskIcon, systemFileSystem, VIRTUAL_DRIVES } from '@/apps/Explorer/model';
import { openPath } from '@/apps/openPath';
import OpticalIcon from '@/assets/icons/device-optical.svg';
import DiskIcon from '@/assets/icons/device-disk.svg';
import { ConsoleFrame, SnapInProps } from './ConsoleFrame';

/** Gestion des disques : les volumes, puis chaque disque en barre. */
export const DiskManagement: React.FC<SnapInProps> = ({ windowId, tree }) => {
  const { t, i18n } = useTranslation('Administration', { keyPrefix: 'disks' });
  const hardDisk = VIRTUAL_DRIVES.find(({ totalBytes }) => totalBytes)!;
  const { totalBytes = 1, freeBytes = 0 } = hardDisk;
  const optical = VIRTUAL_DRIVES.filter(({ id }) => id === 'D');
  return (
    <ConsoleFrame windowId={windowId} tree={tree} actions={[{ label: t('open'), onClick: () => openPath('C:\\') }]}>
      <div className={styles.volumes}>
        <table>
          <thead>
            <tr>
              {['volume', 'layout', 'type', 'fileSystem', 'state', 'capacity', 'free', 'percent'].map((column) => (
                <th key={column}>{t(column)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr aria-selected="true" onDoubleClick={() => openPath('C:\\')}>
              <td><img src={LocalDiskIcon} alt="" />(C:)</td>
              <td>{t('partition')}</td>
              <td>{t('basic')}</td>
              <td>{systemFileSystem()}</td>
              <td>{t('healthySystem')}</td>
              <td>{formatDiskSize(totalBytes)}</td>
              <td>{formatDiskSize(freeBytes)}</td>
              <td>{(freeBytes / totalBytes).toLocaleString(i18n.language, { style: 'percent' })}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className={styles.disks}>
        <div className={styles.disk}>
          <div>
            <b><img src={DiskIcon} alt="" />{t('disk', { number: 0 })}</b>
            {t('basic')}<br />{formatDiskSize(totalBytes)}<br />{t('connected')}
          </div>
          <div>
            <i />
            <p><b>(C:)</b><br />{formatDiskSize(totalBytes)} {systemFileSystem()}<br />{t('healthySystem')}</p>
          </div>
        </div>
        {optical.map(({ id }, index) => (
          <div key={id} className={styles.disk}>
            <div>
              <b><img src={OpticalIcon} alt="" />{t('cdrom', { number: index })}</b>
              DVD ({id}:)<br /><br />{t('noMedia')}
            </div>
          </div>
        ))}
        <div className={styles.diskLegend}><i /> {t('primary')}</div>
      </div>
    </ConsoleFrame>
  );
};
