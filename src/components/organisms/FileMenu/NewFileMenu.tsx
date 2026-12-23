import React from 'react';
import { useTranslation } from 'react-i18next';

import type { ShortcutLaunchArgs } from '@/apps/ShellWizards/launchArgs';
import { useAppsStore } from '@/common/stores/appsStore';
import type { NewEntryKind } from '@/common/fs/operations';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';

/** « Nouveau », du Bureau et de l'Explorateur. */
export const NewFileMenu: React.FC<{ dir: string | null; onCreate: (kind: NewEntryKind) => void }> = ({ dir, onCreate }) => {
  const { t } = useTranslation('common', { keyPrefix: 'desktop.contextMenu' });
  return (
    <MenuItem label={t('new')} disabled={dir === null}>
      <FloatingMenu>
        <MenuItem label={t('folder')} onClick={() => onCreate('folder')} />
        <MenuItem label={t('shortcut')} onClick={() => void useAppsStore.getState().launchApp('newlinkhere.exe', { dir: dir ?? '' } satisfies ShortcutLaunchArgs)} />
        <MenuSeparator />
        <MenuItem label={t('briefcase')} disabled />
        <MenuItem label={t('bitmapImage')} onClick={() => onCreate('bitmap')} />
        <MenuItem label={t('wordPadDocument')} onClick={() => onCreate('document')} />
        <MenuItem label={t('rtfFormatDocument')} onClick={() => onCreate('richText')} />
        <MenuItem label={t('textDocument')} onClick={() => onCreate('text')} />
        <MenuItem label={t('waveSound')} onClick={() => onCreate('wave')} />
        <MenuItem label={t('compressedFolder')} onClick={() => onCreate('archive')} />
      </FloatingMenu>
    </MenuItem>
  );
};
