import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './movie.module.scss';

import { formatDuration } from '@/apps/MediaPlayer/tracks';
import type { Playback } from '../usePlayback';

const SHAPES = {
  play: 'M5 3l8 5-8 5z',
  pause: 'M4 3h3v10H4zM9 3h3v10H9z',
  stop: 'M4 4h8v8H4z',
  start: 'M3 3h2v10H3zM13 3v10L6 8z',
  end: 'M11 3h2v10h-2zM3 3v10l7-5z',
};

/** Curseur de position et boutons de lecture, sous l'écran. */
export const Controls: React.FC<{ playback: Playback }> = ({ playback }) => {
  const { t } = useTranslation('MovieMaker', { keyPrefix: 'controls' });
  const { time, duration, isPlaying } = playback;
  const isEmpty = duration === 0;
  const button = (name: keyof typeof SHAPES, onClick: () => void) => (
    <button type="button" aria-label={t(name)} title={t(name)} disabled={isEmpty} onClick={onClick}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={SHAPES[name]} />
      </svg>
    </button>
  );
  return (
    <div className={styles.controls}>
      <input type="range" aria-label={t('position')} min={0} max={duration || 1} step={0.05} value={time} disabled={isEmpty} onChange={({ target }) => playback.seek(Number(target.value))} />
      <div>
        {button('start', () => playback.seek(0))}
        {isPlaying ? button('pause', playback.pause) : button('play', playback.play)}
        {button('stop', playback.stop)}
        {button('end', () => playback.seek(duration))}
        <time>
          {formatDuration(time)} / {formatDuration(duration)}
        </time>
      </div>
    </div>
  );
};
