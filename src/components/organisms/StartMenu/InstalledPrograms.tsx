import React from 'react';
import { useTranslation } from 'react-i18next';

import { SPECIAL_PATHS } from '@/apps/Explorer/locations';
import { entryToItem } from '@/apps/Explorer/items';
import { openPath } from '@/apps/openPath';
import { START_MENU_PROGRAMS } from '@/apps/Programs/setup/folders';
import ProgramFolderIcon from '@/assets/icons/program-folder.svg';
import { FsDirEntry, useFsStore } from '@/common/fs';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';

const Entry: React.FC<{ entry: FsDirEntry }> = ({ entry }) => {
  const { t } = useTranslation();
  const name = entry.name.replace(/\.lnk$/i, '');
  if (entry.type === 'file') return <MenuItem label={name} icon={entryToItem(entry).icons[16]} onClick={() => openPath(entry.path)} />;
  const entries = useFsStore.getState().readDir(entry.path);
  return (
    <MenuItem label={name} icon={ProgramFolderIcon}>
      <FloatingMenu variant="startMenu">
        {entries.length === 0 && <MenuItem label={t('startMenu.recentEmpty')} disabled />}
        {entries.map((child) => (
          <Entry key={child.path} entry={child} />
        ))}
      </FloatingMenu>
    </MenuItem>
  );
};

/** Ce que les programmes installés, ou l'utilisateur, ont rangé dans « Tous les programmes ». */
export const InstalledPrograms: React.FC = () => {
  const fs = useFsStore.getState();
  const entries = fs.exists(START_MENU_PROGRAMS) ? fs.readDir(START_MENU_PROGRAMS) : [];
  return (
    <>
      {entries
        .filter(({ path, hidden }) => !hidden && path.toLowerCase() !== SPECIAL_PATHS.startup.toLowerCase())
        .map((entry) => (
          <Entry key={entry.path} entry={entry} />
        ))}
    </>
  );
};
