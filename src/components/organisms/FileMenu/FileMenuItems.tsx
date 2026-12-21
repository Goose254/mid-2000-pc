import React from 'react';
import { useTranslation } from 'react-i18next';

import { getAppName, getAppsForFile } from '@/apps/registry';
import { extensionOf, fileKind, getBaseName } from '@/common/fs';
import { useAppsStore } from '@/common/stores/appsStore';
import { isInstalled } from '@/common/stores/componentsStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';
import type { DocumentLaunchArgs } from '@/components/organisms/FileDialog/useFileDocument';

/** Entrées propres à un fichier dans son menu contextuel : modifier, papier peint, « Ouvrir avec ». */
export const FileMenuItems: React.FC<{ path: string }> = ({ path }) => {
  const { t } = useTranslation('common', { keyPrefix: 'fileMenu' });
  const apps = getAppsForFile(getBaseName(path)).filter(({ id }) => isInstalled(id));
  const isImage = fileKind(path) === 'image';
  /** « Modifier » : ce qui s'ouvre avec un programme s'écrit parfois avec un autre. */
  const isSource = ['bat', 'cmd', 'htm', 'html'].includes(extensionOf(path));
  const editor = isImage ? 'mspaint.exe' : isSource && 'notepad.exe';
  const openWith = (appId: string) => void useAppsStore.getState().launchApp(appId, { path } satisfies DocumentLaunchArgs);

  return (
    <>
      {editor && isInstalled(editor) && <MenuItem label={t('edit')} onClick={() => openWith(editor)} />}
      {isImage && (
        <MenuItem
          label={t('setWallpaper')}
          onClick={() => useDisplayStore.getState().change({ wallpaper: path, position: 'stretch' })}
        />
      )}
      {apps.length > 0 && (
        <MenuItem label={t('openWith')}>
          <FloatingMenu>
            {apps.map((app) => (
              <MenuItem key={app.id} label={getAppName(app)} icon={app.icons.xsmall} onClick={() => openWith(app.id)} />
            ))}
          </FloatingMenu>
        </MenuItem>
      )}
    </>
  );
};
