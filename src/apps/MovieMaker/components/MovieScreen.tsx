import React from 'react';
import styles from './movie.module.scss';

import { Clip, clipSource, Effect, frameAt, Movie, Transition } from '../movie';

const FADE = 0.3;

/** Ce qu'un effet fait à l'image, selon l'avancée dans le clip. */
const effectStyle = (effect: Effect, progress: number): React.CSSProperties => {
  switch (effect) {
    case 'fadeIn':
      return { opacity: Math.min(1, progress / FADE) };
    case 'fadeOut':
      return { opacity: Math.min(1, (1 - progress) / FADE) };
    case 'grayscale':
      return { filter: 'grayscale(1)' };
    case 'sepia':
      return { filter: 'sepia(1)' };
    case 'mirror':
      return { transform: 'scaleX(-1)' };
    case 'zoomIn':
      return { transform: `scale(${1 + progress * 0.35})` };
    case 'zoomOut':
      return { transform: `scale(${1.35 - progress * 0.35})` };
    default:
      return {};
  }
};

/** Comment le clip entre par-dessus le précédent. */
const transitionStyle = (transition: Transition, progress: number): React.CSSProperties => {
  const rest = (1 - progress) * 100;
  switch (transition) {
    case 'fade':
      return { opacity: progress };
    case 'slide':
      return { transform: `translateX(${rest}%)` };
    case 'wipe':
      return { clipPath: `inset(0 ${rest}% 0 0)` };
    case 'circle':
      return { clipPath: `circle(${progress * 75}% at 50% 50%)` };
    case 'bars':
      return { maskImage: `repeating-linear-gradient(90deg, #000 0 ${progress * 12.5}%, transparent ${progress * 12.5}% 12.5%)` };
    case 'zoom':
      return { transform: `scale(${progress})` };
    default:
      return {};
  }
};

/** Un clip à un instant : une image, ou un titre. */
export const ClipView: React.FC<{ clip: Clip; progress?: number }> = ({ clip, progress = 0.5 }) => {
  const style = effectStyle(clip.effect, progress);
  if (clip.kind === 'title') {
    return (
      <div className={styles.titleClip} style={{ background: clip.background, ...style }}>
        <strong>{clip.text}</strong>
        {clip.subtitle && <span>{clip.subtitle}</span>}
      </div>
    );
  }
  const source = clipSource(clip);
  return source ? <img src={source} alt="" draggable={false} style={style} /> : <div className={styles.missing}>×</div>;
};

/** L'écran : le film à cet instant. */
export const MovieScreen: React.FC<{ movie: Movie; time: number; label: string }> = ({ movie, time, label }) => {
  const frame = frameAt(movie, time);
  return (
    <div className={styles.screen} role="img" aria-label={label} data-clip={frame ? frame.index + 1 : 0}>
      {frame?.previous && (
        <div className={styles.layer}>
          <ClipView clip={frame.previous} progress={1} />
        </div>
      )}
      {frame && (
        <div className={styles.layer} style={frame.previous ? transitionStyle(frame.clip.transition, frame.transition) : undefined}>
          <ClipView clip={frame.clip} progress={frame.progress} />
        </div>
      )}
    </div>
  );
};
