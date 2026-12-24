import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './car.module.scss';

import { tried } from '@/common/tips/triedStore';
import { systemDate } from '@/common/utils/systemClock';
import { eachDot, widthOf } from '../dots';
import type { LookProps } from '../look';
import { Held, shownPosition, useFrame } from '../frame';
import { PositionSlider, VolumeSlider } from '../Sliders';
import { captionOf, changeZicamp, choosePreset, duration, isRunning, pause, play, position, said, say, seek, step, toggle, useZicamp, useZicampSetting, zicampSetting } from '../player';
import { bass, levels, waveform } from '../spectrum';
import { clock, marquee } from '../text';
import { Pod } from './dolphins';

/** L'écran : points, et leur écart en pixels. */
const [COLUMNS, ROWS, PITCH] = [100, 24, 3];
const WATER = 21;
const SCREENS = ['dolphins', 'wave', 'clock'] as const;
/** Le bouton du volume tourne de -135° à 135°. */
const TURN = 270;
const FALL_MS = 520;

const angleAt = (event: React.PointerEvent): number => {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return (Math.atan2(event.clientY - top - height / 2, event.clientX - left - width / 2) * 180) / Math.PI;
};

/** L'autoradio de la Saxo : un écran bleu, des dauphins, et une façade que l'on emporte. */
export const Car: React.FC<LookProps> = ({ onMenu, onToggleSide, onMinimize, onClose }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const { volume, preset, showsList, showsEqualizer } = useZicampSetting((setting) => setting);
  const index = useZicamp((state) => state.index);
  const isPlaying = useZicamp((state) => state.status === 'playing');
  const [screen, setScreen] = useState(0);
  const [isOff, setIsOff] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const held: Held = useRef<number | null>(null);
  const grip = useRef<{ angle: number; volume: number; moved: number } | null>(null);
  const resumes = useRef(false);
  const [glow] = useState(() => new Float32Array(COLUMNS * ROWS));
  const [pod] = useState(() => new Pod(COLUMNS, WATER));

  useEffect(() => say(t('car.hello')), [t]);

  useFrame((now, elapsed) => {
    const canvas = canvasRef.current;
    const pen = canvas?.getContext('2d');
    if (!canvas || !pen || isOff) return;
    const { tracks, index: current, status } = useZicamp.getState();
    const isOn = status === 'playing';
    // Un point s'éteint moins vite qu'il ne s'allume.
    for (let place = 0; place < glow.length; place += 1) glow[place] *= 0.62;
    const dot = (x: number, y: number, force = 1) => {
      if (x >= 0 && x < COLUMNS && y >= 0 && y < ROWS) glow[y * COLUMNS + x] = Math.max(glow[y * COLUMNS + x], force);
    };
    const write = (text: string, x: number, y: number, force = 1, scale = 1) =>
      eachDot(text, (column, row) => {
        for (let one = 0; one < scale * scale; one += 1) dot(x + column * scale + (one % scale), y + row * scale + Math.floor(one / scale), force);
      });
    const at = shownPosition(held);
    const title = status === 'failed' ? t('missing') : captionOf(tracks[current]);
    const mode = SCREENS[screen];
    const message = said();
    if (mode === 'clock' && !message) {
      const date = systemDate();
      const time = `${String(date.getHours()).padStart(2, '0')}${now % 1 < 0.5 ? ':' : ' '}${String(date.getMinutes()).padStart(2, '0')}`;
      write(time, Math.round((COLUMNS - widthOf(time) * 2) / 2), 3, 1, 2);
      levels(COLUMNS / 2).forEach((level, column) => {
        for (let row = 0; row < Math.round(level * 5); row += 1) dot(column * 2, ROWS - 1 - row, 0.55);
      });
    } else {
      write(message ?? marquee(title, 12, Math.floor(now * 5)), 0, 0);
      if (!message) write(clock(at), COLUMNS - widthOf(clock(at)), 0, 0.75);
      if (mode === 'wave') {
        const heights = waveform(COLUMNS).map((value) => Math.round(15 - value * 13));
        heights.forEach((row, column) => {
          const before = heights[Math.max(0, column - 1)];
          for (let y = Math.min(row, before); y <= Math.max(row, before); y += 1) dot(column, Math.max(8, y));
        });
      } else {
        // La mer monte avec la musique, et les dauphins sautent par-dessus.
        const bars = levels(25);
        for (let column = 0; column < COLUMNS; column += 1) {
          const swell = isOn ? bars[Math.floor(column / 4)] * 11 : 0;
          const wave = 1 + Math.sin(column * 0.28 + now * 2.2) * 0.7 + Math.sin(column * 0.11 - now * 1.3) * 0.8;
          const height = Math.round(Math.max(1, wave + (column % 4 === 3 ? 0 : swell)));
          for (let row = 0; row < height; row += 1) dot(column, ROWS - 1 - row, row === height - 1 ? 0.95 : 0.42);
        }
        pod.draw(now, elapsed, isOn ? bass() : 0, dot);
      }
    }
    // Un filet tout en bas dit où en est le morceau.
    const done = duration() > 0 ? Math.round((at / duration()) * COLUMNS) : 0;
    if (mode !== 'clock') for (let column = 0; column < done; column += 1) dot(column, ROWS - 1, 1);

    const ratio = window.devicePixelRatio || 1;
    const [width, height] = [COLUMNS, ROWS].map((count) => Math.round(count * PITCH * ratio));
    if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height];
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.fillStyle = '#030b1e';
    pen.fillRect(0, 0, COLUMNS * PITCH, ROWS * PITCH);
    for (let place = 0; place < glow.length; place += 1) {
      const [x, y, force] = [(place % COLUMNS) * PITCH, Math.floor(place / COLUMNS) * PITCH, glow[place]];
      if (force > 0.08) {
        pen.fillStyle = `rgb(40 130 255 / ${force * 28}%)`;
        pen.fillRect(x - 1.5, y - 1.5, PITCH + 2.4, PITCH + 2.4);
      }
      pen.fillStyle = force > 0.08 ? `rgb(${60 + force * 150} ${130 + force * 105} 255 / ${35 + force * 65}%)` : '#0b1f47';
      pen.fillRect(x, y, PITCH - 0.7, PITCH - 0.7);
    }
  });

  const turn = (event: React.PointerEvent) => {
    if (!grip.current) return;
    // Le plus court chemin entre deux angles : la main peut passer derrière le bouton.
    const angle = angleAt(event);
    const delta = ((angle - grip.current.angle + 540) % 360) - 180;
    grip.current.moved += Math.abs(delta);
    grip.current.angle = angle;
    grip.current.volume = Math.min(1, Math.max(0, grip.current.volume + delta / TURN));
    if (grip.current.moved < 4) return;
    changeZicamp({ volume: grip.current.volume });
    say(t('car.volume', { percent: Math.round(grip.current.volume * 100) }));
  };

  const release = () => {
    resumes.current = isRunning();
    pause();
    setIsOff(true);
    tried('skins-facade');
  };
  const putBack = () => {
    setIsOff(false);
    glow.fill(0);
    say(t('car.hello'));
    if (resumes.current) setTimeout(() => play(), FALL_MS);
  };

  const key = (label: string, face: React.ReactNode, onClick: (event: React.MouseEvent) => void, className = '', isLit?: boolean) => (
    <button type="button" className={`${styles.key} ${className}`} aria-label={label} title={label} aria-pressed={isLit} onClick={onClick}>
      {face}
    </button>
  );

  return (
    <div className={styles.dash} onContextMenu={onMenu} data-drag-window="">
      <div className={styles.slot}>
        {isOff && (
          <button type="button" className={styles.empty} onClick={putBack}>
            <span className={styles.pins} />
            <span className={styles.spy} />
            {t('car.empty')}
          </button>
        )}
      </div>
      <div className={`${styles.face} ${isOff ? styles.off : ''}`} data-drag-window="" {...(isOff && { inert: '' })}>
        <div
          className={styles.knob}
          onPointerDown={(event) => {
            event.stopPropagation();
            event.currentTarget.setPointerCapture(event.pointerId);
            grip.current = { angle: angleAt(event), volume: zicampSetting().volume, moved: 0 };
          }}
          onPointerMove={turn}
          onPointerUp={() => {
            if (grip.current && grip.current.moved < 4) toggle();
            grip.current = null;
          }}
          title={t('car.knob')}
          style={{ '--turned': `${volume * TURN}deg` } as React.CSSProperties}
        >
          <i style={{ transform: `rotate(${volume * TURN - TURN / 2}deg)` }} />
          <VolumeSlider className={styles.knobInput} />
        </div>
        <button type="button" className={styles.release} aria-label={t('car.release')} title={t('car.release')} onClick={release} />
        <b className={styles.brand}>KEVWOOD</b>
        <span className={styles.watts}>MP3 / WMA &nbsp; 4 x 45 W</span>
        <div className={styles.glass}>
          <canvas ref={canvasRef} aria-hidden="true" />
          <PositionSlider held={held} className={styles.place} />
        </div>
        <div className={styles.presets}>
          {[1, 2, 3, 4, 5, 6].map((number) => <React.Fragment key={number}>{key(t('car.track', { number }), number, () => play(number - 1), '', index === number - 1)}</React.Fragment>)}
        </div>
        <div className={styles.cross}>
          {key(t('car.forward'), '▲', () => seek(Math.min(duration() - 0.5, position() + 10)), styles.up)}
          {key(t('previous'), '◄◄', () => step(-1), styles.left)}
          {key(isPlaying ? t('pause') : t('play'), isPlaying ? '❚❚' : '►', toggle, styles.middle)}
          {key(t('next'), '►►', () => step(1), styles.right)}
          {key(t('car.back'), '▼', () => seek(position() - 10), styles.down)}
        </div>
        <div className={styles.column}>
          {key(t('menu'), 'SRC', onMenu)}
          {key(t('display'), 'DISP', () => setScreen((screen + 1) % SCREENS.length))}
          {key(t('car.loud'), 'LOUD', () => choosePreset(preset === 'boom' ? 'flat' : 'boom'), '', preset === 'boom')}
          {key(t('equalizer'), 'EQ', () => onToggleSide('equalizer'), '', showsEqualizer)}
          {key(t('list'), 'LIST', () => onToggleSide('list'), '', showsList)}
        </div>
      </div>
      <div className={styles.caption}>
        <button type="button" aria-label={t('minimize')} title={t('minimize')} onClick={onMinimize}>_</button>
        <button type="button" aria-label={t('close')} title={t('close')} onClick={onClose}>×</button>
      </div>
    </div>
  );
};
