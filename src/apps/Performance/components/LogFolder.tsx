import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './performance.module.scss';

import FolderIcon from '@/assets/icons/folder.svg';
import { LOG_FOLDERS, perfIcon } from '../nodes';

/** « Journaux et alertes de performance » : ses trois dossiers, et le journal d'exemple de Windows. */
export const LogFolder: React.FC<{ id: string; onOpen: (id: string) => void }> = ({ id, onOpen }) => {
  const { t } = useTranslation('Performance');
  const isRoot = id === 'root';
  const rows = isRoot
    ? [{ id: 'monitor', icon: perfIcon('node-monitor'), cells: [t('tree.monitor')] }, { id: 'logs', icon: perfIcon('node-logs'), cells: [t('tree.logs')] }]
    : id === 'logs'
      ? LOG_FOLDERS.map((folder) => ({ id: folder, icon: FolderIcon, cells: [t(`tree.${folder}`), t(`list.${folder}About`)] }))
      : id === 'counterLogs'
        ? [{ id: '', icon: perfIcon('log'), cells: [t('list.overview'), t('list.overviewAbout'), t('list.binary'), 'C:\\PerfLogs\\System_Overview.blg'] }]
        : [];
  const columns = isRoot ? ['name'] : id === 'logs' ? ['name', 'description'] : id === 'alerts' ? ['name', 'comment'] : ['name', 'comment', 'type', 'file'];
  return (
    <div className={styles.folder}>
      <table>
        <thead>
          <tr>{columns.map((key) => <th key={key}>{t(`list.${key}`)}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.cells[0]} onDoubleClick={() => row.id && onOpen(row.id)}>
              {row.cells.map((cell, index) => (
                <td key={index}>
                  {index === 0 && <img src={row.icon} alt="" />}
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p>{t('list.empty')}</p>}
    </div>
  );
};
