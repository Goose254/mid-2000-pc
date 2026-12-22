import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './chrome.module.scss';

import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { formatDateTime, formatDiskSize, formatSize, MyComputerIcon, objectCount } from '../model';
import { CATEGORIES } from '../controlPanel';
import { useExplorer } from '../useExplorer';

/** Barre d'état : nombre d'objets, taille des fichiers et zone « Poste de travail ». */
export const StatusBar: React.FC = () => {
  const { t } = useTranslation('Explorer');
  const { t: tCommon } = useTranslation();
  const { items, selectedItems, state, options } = useExplorer();
  const showsCategories = state.location.kind === 'control' && !options.classicControlPanel;

  const files = (selectedItems.length > 0 ? selectedItems : items).filter((item) => item.kind === 'file');
  const single = selectedItems.length === 1 ? selectedItems[0] : null;

  let summary = objectCount(showsCategories ? CATEGORIES.length : items.length);
  if (single?.kind === 'file') {
    summary = t('status.file', {
      type: single.typeLabel,
      date: formatDateTime(single.modifiedAt),
      size: formatSize('file', single.size),
    });
  } else if (selectedItems.length > 0) {
    summary = t('status.selected', { count: selectedItems.length });
  }

  return (
    <WindowStatusBar>
      <StatusBarItem>{summary}</StatusBarItem>
      <StatusBarItem className={styles.statusSize}>
        {files.length > 0 && formatDiskSize(files.reduce((sum, file) => sum + file.size, 0))}
      </StatusBarItem>
      <StatusBarItem className={styles.statusZone}>
        <img src={MyComputerIcon} alt="" width={16} height={16} />
        <span>{tCommon('places.myComputer')}</span>
      </StatusBarItem>
    </WindowStatusBar>
  );
};
