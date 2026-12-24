import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tools.module.scss';

import { openHelp } from '@/apps/HelpCenter/openHelp';
import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { playSound } from '@/common/sound/playSound';
import { useSoundStore } from '@/common/sound/soundStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { StatusBarItem } from '@/components/atoms/StatusBarItem/StatusBarItem';
import { WindowStatusBar } from '@/components/atoms/WindowStatusBar/WindowStatusBar';
import { MenuBar } from '@/components/molecules/MenuBar/MenuBar';
import { AboutDialog } from '@/components/organisms/Dialog/AboutDialog';
import MixerIcon from '@/assets/icons/mixer.svg';
import SpeakerLeftIcon from '@/assets/pictures/mixer-left.png';
import SpeakerRightIcon from '@/assets/pictures/mixer-right.png';
import { RECORDING_LINES, useMixerStore } from '../mixer';
import { CHANNELS, MixerPropertiesDialog, ToneDialog } from './MixerDialogs';

/** Largeur du réglage général et des autres, hauteur de la fenêtre avec et sans « Avancé ». */
const MASTER_WIDTH = 146;
const STRIP_WIDTH = 105;
const HEIGHTS = { plain: 300, advanced: 326 };

interface StripProps {
  name: string;
  /** Réglage général, plus large que les autres. */
  isMaster?: boolean;
  muteLabel: string;
  volume: number;
  balance: number;
  isMuted: boolean;
  /** Bouton « Avancé », sous la case. */
  onAdvanced?: () => void;
  onChange: (changes: { volume?: number; balance?: number; isMuted?: boolean }) => void;
}

/** Une tranche : balance, volume et coupure du son. */
const Strip: React.FC<StripProps> = ({ name, isMaster, muteLabel, volume, balance, isMuted, onAdvanced, onChange }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'mixer' });
  return (
    <div role="group" aria-label={name} className={isMaster ? styles.master : undefined}>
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
      <Checkbox
        label={muteLabel}
        checked={isMuted}
        onChange={({ target }) => {
          onChange({ isMuted: target.checked });
          tried('couper-son-wave');
        }}
      />
      {onAdvanced && <Button className={styles.advanced} onClick={onAdvanced}>{t('advancedButton')}</Button>}
    </div>
  );
};

/** Contrôle du volume (`sndvol32.exe`). */
export const VolumeMixerMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('SystemTools', { keyPrefix: 'mixer' });
  const { t: tCommon } = useTranslation();
  const { settings, change } = useSoundStore();
  const mixer = useMixerStore();
  const { mode, hidden, showsAdvanced, source, recording } = mixer.settings;
  const [dialog, setDialog] = useState<'properties' | 'tone' | 'about' | null>(null);
  const closeDialog = () => setDialog(null);

  const isPlayback = mode === 'playback';
  const hasMaster = isPlayback && !hidden.includes('master');
  const channels = isPlayback ? CHANNELS.filter((channel) => !hidden.includes(channel)) : [];
  const lines = isPlayback ? [] : RECORDING_LINES.filter((line) => !hidden.includes(line));
  const count = channels.length + lines.length;
  const hasAdvanced = isPlayback && showsAdvanced;
  useEffect(() => {
    useWindowsStore.getState().updateWindow(windowId, {
      title: t(isPlayback ? 'title' : 'recordingTitle'),
      size: { width: Math.max(170, (hasMaster ? MASTER_WIDTH : 8) + count * STRIP_WIDTH - 5), height: hasAdvanced ? HEIGHTS.advanced : HEIGHTS.plain },
    });
  }, [windowId, isPlayback, hasMaster, count, hasAdvanced, t]);
  return (
    <div className={styles.window}>
      <MenuBar
        menus={[
          {
            label: t('options'),
            items: [
              { label: t('properties'), onClick: () => setDialog('properties') },
              { label: t('advanced'), mark: hasAdvanced && 'check', disabled: !isPlayback, onClick: () => mixer.change({ showsAdvanced: !showsAdvanced }) },
              null,
              { label: t('exit'), onClick: () => useWindowsStore.getState().closeWindow(windowId) },
            ],
          },
          { label: tCommon('helpMenu'), items: [{ label: t('topics'), onClick: () => openHelp('sound') }, null, { label: t('about'), onClick: () => setDialog('about') }] },
        ]}
      />
      <div className={styles.mixer}>
        {hasMaster && (
          <Strip
            name={t('master')}
            isMaster
            muteLabel={t('muteAll')}
            volume={settings.volume}
            balance={settings.balance}
            isMuted={settings.isMuted}
            onAdvanced={hasAdvanced ? () => setDialog('tone') : undefined}
            onChange={change}
          />
        )}
        {lines.map((line) => (
          // On n'enregistre qu'une entrée à la fois : « Sélectionner » vaut un bouton d'option.
          <Strip
            key={line}
            name={t(line)}
            muteLabel={t('select')}
            {...recording[line]}
            isMuted={source === line}
            onChange={({ isMuted, ...level }) => mixer.change(isMuted === undefined ? { recording: { ...recording, [line]: { ...recording[line], ...level } } } : { source: line })}
          />
        ))}
        {channels.map((channel) => (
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
      {dialog === 'properties' && <MixerPropertiesDialog windowId={windowId} onClose={closeDialog} />}
      {dialog === 'tone' && <ToneDialog windowId={windowId} onClose={closeDialog} />}
      {dialog === 'about' && <AboutDialog windowId={windowId} title={t('about')} program={t('title')} icon={MixerIcon} onClose={closeDialog} />}
    </div>
  );
};
