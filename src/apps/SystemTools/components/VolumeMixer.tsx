import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { playSound } from '@/common/sound/playSound';
import { SoundChannel, useSoundStore } from '@/common/sound/soundStore';
import { useAppsStore } from '@/common/stores/appsStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import MixerIcon from '@/assets/icons/mixer.svg';
import SpeakerLeftIcon from '@/assets/pictures/mixer-left.png';
import SpeakerRightIcon from '@/assets/pictures/mixer-right.png';

const CHANNELS: SoundChannel[] = ['wave', 'synth', 'line', 'cd'];

interface StripProps {
  name: string;
  muteLabel: string;
  volume: number;
  balance: number;
  isMuted: boolean;
  onChange: (changes: { volume?: number; balance?: number; isMuted?: boolean }) => void;
}

/** Une tranche : balance, volume et coupure du son. */
const Strip: React.FC<StripProps> = ({ name, muteLabel, volume, balance, isMuted, onChange }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'mixer' });
  return (
    <div role="group" aria-label={name}>
      <strong>{name}</strong>
      <span className={styles.volumeLabel}>{t('balance')}</span>
      <img className={styles.left} src={SpeakerLeftIcon} alt="" />
      <img className={styles.right} src={SpeakerRightIcon} alt="" />
      <input
        type="range"
        className={styles.balance}
        min={-1}
        max={1}
        step={0.1}
        aria-label={`${name} - ${t('balance')}`}
        value={balance}
        onChange={({ target }) => onChange({ balance: Number(target.value) })}
        onPointerUp={() => playSound('ding')}
      />
      <span className={styles.volumeLabel}>{t('volume')}</span>
      <input
        type="range"
        className={styles.level}
        min={0}
        max={1}
        step={0.02}
        aria-label={`${name} - ${t('volume')}`}
        value={volume}
        onChange={({ target }) => onChange({ volume: Number(target.value) })}
        onPointerUp={() => playSound('ding')}
      />
      <Checkbox label={muteLabel} checked={isMuted} onChange={({ target }) => onChange({ isMuted: target.checked })} />
    </div>
  );
};

/** Contrôle du volume (`sndvol32.exe`). */
export const VolumeMixerMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'mixer' });
  const { t: tCommon } = useTranslation();
  const { settings, change } = useSoundStore();
  const [showsAbout, setShowsAbout] = useState(false);
  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('options'),
            items: [
              { label: t('properties'), onClick: () => void useAppsStore.getState().launchApp('mmsys.cpl') },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('about'), onClick: () => setShowsAbout(true) }] },
        ]}
      />
      <div className={styles.mixer}>
        <Strip name={t('master')} muteLabel={t('muteAll')} volume={settings.volume} balance={settings.balance} isMuted={settings.isMuted} onChange={change} />
        {CHANNELS.map((channel) => (
          <Strip
            key={channel}
            name={t(channel)}
            muteLabel={t('mute')}
            {...settings.channels[channel]}
            onChange={(changes) => change({ channels: { ...settings.channels, [channel]: { ...settings.channels[channel], ...changes } } })}
          />
        ))}
      </div>
      <WindowStatusBar>
        <StatusBarItem>Realtek AC&apos;97 Audio</StatusBarItem>
      </WindowStatusBar>
      {showsAbout && <AboutDialog windowId={windowId} title={t('about')} program={t('title')} icon={MixerIcon} onClose={() => setShowsAbout(false)} />}
    </div>
  );
};
