import React from 'react';
import { useTranslation } from 'react-i18next';

import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { MenuSeparator } from '@/components/atoms/MenuSeparator/MenuSeparator';
import { useSharewareStore } from '../settings';
import { give, usePixelStore } from './pixelStore';

/** Menu de l'icône près de l'horloge, et du clic droit sur la chatte. */
export const PixelMenu: React.FC<{ onAbout: () => void; onQuit: () => void }> = ({ onAbout, onQuit }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'pixel' });
  const isAsleep = usePixelStore((state) => state.isAsleep);
  const { settings, change } = useSharewareStore();
  return (
    <>
      <MenuItem label={t('call')} primary onClick={() => give('call')} />
      <MenuItem label={t('ball')} onClick={() => give('ball')} />
      <MenuItem label={t('bowl')} onClick={() => give('bowl')} />
      <MenuSeparator />
      <MenuItem label={t('sleep')} mark={isAsleep && 'check'} onClick={() => give(isAsleep ? 'wake' : 'sleep')} />
      <MenuItem label={t('mute')} mark={settings.isPixelMute && 'check'} onClick={() => change({ isPixelMute: !settings.isPixelMute })} />
      <MenuSeparator />
      <MenuItem label={t('about')} onClick={onAbout} />
      <MenuItem label={t('quit')} onClick={onQuit} />
    </>
  );
};
