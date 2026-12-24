import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './zicamp.module.scss';

import { Held, useFrame } from './frame';
import { changeZicamp, duration, position, say, seek, useZicamp, useZicampSetting } from './player';
import { clock } from './text';

/** Curseur de position : invisible, l'habillage dessine le sien par-dessous. */
export const PositionSlider: React.FC<{ held: Held; className?: string; style?: React.CSSProperties }> = ({ held, className, style }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const isStopped = useZicamp(({ status }) => status !== 'playing' && status !== 'paused');
  const ref = useRef<HTMLInputElement>(null);
  useFrame(() => {
    const input = ref.current;
    if (!input || held.current !== null) return;
    input.max = String(Math.max(1, Math.ceil(duration())));
    input.value = String(position());
    input.setAttribute('aria-valuetext', clock(position()));
  });
  const release = () => {
    if (held.current === null) return;
    seek(held.current);
    held.current = null;
  };
  return (
    <input
      ref={ref}
      type="range"
      min={0}
      step={0.1}
      defaultValue={0}
      disabled={isStopped}
      className={`${styles.slider} ${className ?? ''}`}
      style={style}
      aria-label={t('position')}
      onChange={({ target }) => {
        held.current = Number(target.value);
        say(`${clock(held.current)} / ${clock(duration())}`);
      }}
      onPointerUp={release}
      onKeyUp={release}
      onBlur={release}
    />
  );
};

export const VolumeSlider: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const volume = useZicampSetting((setting) => setting.volume);
  return (
    <input
      type="range"
      min={0}
      max={100}
      value={Math.round(volume * 100)}
      className={`${styles.slider} ${className ?? ''}`}
      style={style}
      aria-label={t('volume')}
      aria-valuetext={`${Math.round(volume * 100)} %`}
      onChange={({ target }) => {
        changeZicamp({ volume: Number(target.value) / 100 });
        say(t('volumeNow', { percent: target.value }));
      }}
    />
  );
};
