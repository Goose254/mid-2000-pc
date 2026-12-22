import { useCallback, useEffect, useRef, useState } from 'react';

import { loadTrack } from '@/apps/MediaPlayer/tracks';
import { getAudioContext } from '@/common/sound/playSound';
import { masterVolume, useSoundStore } from '@/common/sound/soundStore';
import { Movie, movieDuration } from './movie';

export interface Playback {
  time: number;
  duration: number;
  isPlaying: boolean;
  play: () => void;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
}

/** Horloge d'un film, et sa musique. */
export const usePlayback = (movie: Movie): Playback => {
  const [time, setTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  /** Changé à chaque saut : la lecture repart de la nouvelle position. */
  const [jump, setJump] = useState(0);
  const timeRef = useRef(0);
  const duration = movieDuration(movie);
  const { music } = movie;

  const show = useCallback((next: number) => {
    timeRef.current = next;
    setTime(next);
  }, []);

  // Un clip retiré ou raccourci : on ne reste pas après la fin.
  useEffect(() => {
    if (timeRef.current > duration) show(duration);
  }, [duration, show]);

  useEffect(() => {
    if (!isPlaying) return;
    const from = timeRef.current;
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const next = from + Math.max(0, now - startedAt) / 1000;
      if (next >= duration) {
        show(duration);
        setIsPlaying(false);
        return;
      }
      show(next);
      frame = requestAnimationFrame(tick);
    });

    const context = music ? getAudioContext() : null;
    let source: AudioBufferSourceNode | null = null;
    let gain: GainNode | null = null;
    let isOver = false;
    const applyVolume = () => {
      if (gain) gain.gain.value = 0.8 * masterVolume();
    };
    const unsubscribe = useSoundStore.subscribe(applyVolume);
    if (context && music) {
      loadTrack(context, music)
        .then((buffer) => {
          const offset = from + (performance.now() - startedAt) / 1000;
          if (isOver || offset >= buffer.duration) return;
          gain = context.createGain();
          applyVolume();
          source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(gain).connect(context.destination);
          source.start(0, offset);
        })
        // Le morceau a quitté le disque : le film reste muet.
        .catch(() => undefined);
    }
    return () => {
      isOver = true;
      cancelAnimationFrame(frame);
      unsubscribe();
      source?.stop();
      gain?.disconnect();
    };
  }, [isPlaying, jump, duration, music, show]);

  return {
    time,
    duration,
    isPlaying,
    play: () => {
      if (duration === 0) return;
      if (timeRef.current >= duration) show(0);
      setIsPlaying(true);
    },
    pause: () => setIsPlaying(false),
    stop: () => {
      setIsPlaying(false);
      show(0);
    },
    seek: (next) => {
      show(Math.min(duration, Math.max(0, next)));
      setJump((count) => count + 1);
    },
  };
};
