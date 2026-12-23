import React from 'react';
import { useTranslation } from 'react-i18next';

import { extractAll } from '@/apps/ShellWizards/launch';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import type { ExplorerItem } from '../items';
import { isArchive } from '../model';

/** « Extraire tout... » d'un dossier compressé. */
export const ArchiveItem: React.FC<{ item: ExplorerItem }> = ({ item }) => {
  const { t } = useTranslation('Explorer');
  const { path } = item;
  return item.kind === 'folder' && path && isArchive(path) ? <MenuItem label={t('menu.file.extractAll')} onClick={() => extractAll(path)} /> : null;
};
