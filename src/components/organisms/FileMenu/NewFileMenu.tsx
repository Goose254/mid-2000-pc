import React from 'react';
import { useTranslation } from 'react-i18next';

import type { NewEntryKind } from '@/common/fs/operations';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { FloatingMenu } from '@/components/molecules/FloatingMenu/FloatingMenu';

/** « Nouveau », du Bureau et de l'Explorateur. */
export const NewFileMenu: React.FC<{ disabled?: boolean; onCreate: (kind: NewEntryKind) => void }> = ({ disabled, onCreate }) => {
  const { t } = useTranslation('common', { keyPrefix: 'desktop.contextMenu' });
  return (
    <MenuItem label={t('new')} disabled={disabled}>
      <FloatingMenu>
        <MenuItem label={t('folder')} onClick={() => onCreate('folder')} />
        <MenuItem label={t('shortcut')} disabled />
        <MenuSeparator />
        <MenuItem label={t('briefcase')} disabled />
        <MenuItem label={t('bitmapImage')} onClick={() => onCreate('bitmap')} />
        <MenuItem label={t('wordPadDocument')} onClick={() => onCreate('document')} />
        <MenuItem label={t('rtfFormatDocument')} onClick={() => onCreate('richText')} />
        <MenuItem label={t('textDocument')} onClick={() => onCreate('text')} />
        <MenuItem label={t('waveSound')} disabled />
        <MenuItem label={t('compressedFolder')} disabled />
      </FloatingMenu>
    </MenuItem>
  );
};
