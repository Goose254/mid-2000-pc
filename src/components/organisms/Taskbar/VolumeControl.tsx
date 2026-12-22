import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Taskbar.module.scss';

import { useAppsStore } from '@/common/stores/appsStore';
import { playSound } from '@/common/sound/playSound';
import { useSoundStore } from '@/common/sound/soundStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { MenuItem } from '@/components/atoms/MenuItem/MenuItem';
import { ContextMenu } from '@/components/molecules/PopupMenu/ContextMenu';
import SoundIcon from '@/assets/icons/sound.svg';
import MutedIcon from '@/assets/icons/sound-muted.svg';

/** Haut-parleur de la zone de notification et son curseur de volume. */
export const VolumeControl: React.FC = () => {
  const { t } = useTranslation('common', { keyPrefix: 'taskbar' });
  const { settings, change } = useSoundStore();
  const [isOpen, setIsOpen] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const openMixer = () => void useAppsStore.getState().launchApp('sndvol32.exe');
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    window.addEventListener('pointerdown', closeOutside, true);
    return () => window.removeEventListener('pointerdown', closeOutside, true);
  }, [isOpen]);

  return (
    <span
      ref={rootRef}
      className={styles.volume}
      onKeyDown={(event) => event.key === 'Escape' && setIsOpen(false)}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      <button type="button" title={t('volume')} aria-label={t('volume')} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} onDoubleClick={openMixer}>
        <img src={settings.isMuted ? MutedIcon : SoundIcon} alt="" />
      </button>
      {isOpen && (
        <div className={styles.volumePopup} data-popup="">
          <div>{t('volume')}</div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.volume * 100)}
            aria-label={t('volume')}
            autoFocus
            onChange={(event) => change({ volume: Number(event.target.value) / 100 })}
            onPointerUp={() => playSound('ding')}
          />
          <Checkbox label={t('mute')} checked={settings.isMuted} onChange={(event) => change({ isMuted: event.target.checked })} />
        </div>
      )}
      {menu && (
        <ContextMenu {...menu} onClose={() => setMenu(null)}>
          <MenuItem label={t('openVolume')} primary onClick={openMixer} />
          <MenuItem label={t('adjustSound')} onClick={() => useAppsStore.getState().launchApp('mmsys.cpl')} />
        </ContextMenu>
      )}
    </span>
  );
};
