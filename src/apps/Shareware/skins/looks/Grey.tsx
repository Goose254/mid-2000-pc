import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './grey.module.scss';

import { widthOf, writeDots } from '../dots';
import { LOOK_SIZES, LookProps } from '../look';
import { drawMarmot, MARMOT_SIZE, Mood } from '../marmotSprite';
import { Held, shownPosition, useFrame } from '../frame';
import { PositionSlider, VolumeSlider } from '../Sliders';
import { captionOf, changeZicamp, duration, MARMOT, pause, play, said, step, stop, useZicamp, zicampSetting } from '../player';
import { bass, levels, waveform } from '../spectrum';
import { clock, marquee } from '../text';

type ButtonId = 'menu' | 'minimize' | 'close' | 'previous' | 'play' | 'pause' | 'stop' | 'next' | 'open' | 'shuffle' | 'repeat' | 'equalizer' | 'list';
type Pen = CanvasRenderingContext2D;

const { width: WIDTH, height: HEIGHT } = LOOK_SIZES.grey;
/** Place de chaque bouton : gauche, haut, largeur, hauteur. */
const BUTTONS: Record<ButtonId, [x: number, y: number, width: number, height: number]> = {
  menu: [4, 2, 14, 10],
  minimize: [247, 3, 9, 8],
  close: [259, 3, 9, 8],
  equalizer: [189, 47, 24, 12],
  list: [216, 47, 51, 12],
  previous: [8, 89, 23, 18],
  play: [31, 89, 23, 18],
  pause: [54, 89, 23, 18],
  stop: [77, 89, 23, 18],
  next: [100, 89, 23, 18],
  open: [129, 89, 21, 18],
  shuffle: [154, 91, 46, 14],
  repeat: [201, 91, 46, 14],
};
const ICONS: Partial<Record<ButtonId, string>> = {
  previous: '#...#...#/#..##..##/#.###.###/#########/#.###.###/#..##..##/#...#...#',
  play: '##...../####.../######./#######/######./####.../##.....',
  pause: '##..##/##..##/##..##/##..##/##..##/##..##/##..##',
  stop: '#######/#######/#######/#######/#######/#######/#######',
  next: '#...#...#/##..##..#/###.###.#/#########/###.###.#/##..##..#/#...#...#',
  open: '...#.../..###../.#####./#######/......./#######/#######',
  minimize: '...../...../...../#####',
  close: '#...#/.#.#./..#../.#.#./#...#',
};
const [GREEN, DIM, LIGHT, EDGE, SHADE, FACE] = ['#3dea52', '#0e3216', '#8d94b8', '#5a6084', '#12131c', '#383c54'];
const SCREEN = { x: 8, y: 18, width: 98, height: 44 };
const TITLE = { x: 113, y: 19, room: 25 };
const VOLUME = { x: 113, y: 48, width: 70, height: 10 };
const PLACE = { x: 8, y: 69, width: 259, height: 11 };
const BARS = { x: 13, y: 43, count: 19, height: 16 };

const box = (pen: Pen, x: number, y: number, width: number, height: number, color: string): void => {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
};
/** Un relief d'un pixel : bombé, ou creux. */
const relief = (pen: Pen, x: number, y: number, width: number, height: number, isRaised: boolean, face?: string): void => {
  if (face) box(pen, x, y, width, height, face);
  box(pen, x, y, width, 1, isRaised ? LIGHT : SHADE);
  box(pen, x, y, 1, height, isRaised ? LIGHT : SHADE);
  box(pen, x, y + height - 1, width, 1, isRaised ? SHADE : EDGE);
  box(pen, x + width - 1, y, 1, height, isRaised ? SHADE : EDGE);
};
const stamp = (pen: Pen, drawing: string, x: number, y: number, color: string): void => {
  pen.fillStyle = color;
  drawing.split('/').forEach((line, row) => [...line].forEach((key, column) => key === '#' && pen.fillRect(x + column, y + row, 1, 1)));
};

/** Barres allumées de chaque chiffre : haut, haut gauche, haut droite, milieu, bas gauche, bas droite, bas. */
const DIGITS = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
const BAR_PLACES = [[1, 0, 6, 2], [0, 1, 2, 5], [6, 1, 2, 5], [1, 5, 6, 2], [0, 7, 2, 5], [6, 7, 2, 5], [1, 11, 6, 2]];
const digit = (pen: Pen, value: number | null, x: number, y: number): void =>
  BAR_PLACES.forEach(([left, top, width, height], index) => box(pen, x + left, y + top, width, height, value !== null && DIGITS[value][index] === '1' ? GREEN : DIM));

/** Métal brossé : chaque ligne a sa nuance. */
const metal = (pen: Pen): void => {
  for (let y = 0; y < HEIGHT; y += 1) {
    const light = 25 + 6 * (1 - y / HEIGHT) + ((y * 37) % 5) * 0.5;
    box(pen, 0, y, WIDTH, 1, `hsl(230 19% ${light}%)`);
  }
};

/** L'habillage d'origine, dessiné par Maxime un pixel à la fois. */
export const Grey: React.FC<LookProps> = ({ onMenu, onOpen, onToggleSide, onMinimize, onClose }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pressed, setPressed] = useState<ButtonId | null>(null);
  const held: Held = useRef<number | null>(null);
  const [bars] = useState(() => ({ heights: Array<number>(BARS.count).fill(0), caps: Array<number>(BARS.count).fill(0), falls: Array<number>(BARS.count).fill(0) }));
  const [shows, setShows] = useState<'bars' | 'wave' | 'nothing'>('bars');
  const [isLeft, setIsLeft] = useState(false);

  const actions: Record<ButtonId, (event: React.MouseEvent) => void> = {
    menu: onMenu,
    minimize: onMinimize,
    close: onClose,
    previous: () => step(-1),
    play: () => play(),
    pause: () => (useZicamp.getState().status === 'paused' ? play() : pause()),
    stop: () => stop(),
    next: () => step(1),
    open: onOpen,
    shuffle: () => changeZicamp({ isShuffled: !zicampSetting().isShuffled }),
    repeat: () => changeZicamp({ isRepeated: !zicampSetting().isRepeated }),
    equalizer: () => onToggleSide('equalizer'),
    list: () => onToggleSide('list'),
  };

  const drawSound = (pen: Pen, elapsed: number): void => {
    const { x, y, count, height } = BARS;
    if (shows === 'nothing') return;
    if (shows === 'wave') {
      const width = count * 4 - 1;
      pen.fillStyle = GREEN;
      waveform(width).forEach((value, index) => pen.fillRect(x + index, Math.round(y + height / 2 - value * height * 0.8), 1, 1));
      return;
    }
    levels(count).forEach((level, index) => {
      const { heights, caps, falls } = bars;
      heights[index] = Math.max(level * height, heights[index] - elapsed * 42);
      if (heights[index] >= caps[index]) [caps[index], falls[index]] = [heights[index], 0];
      else {
        falls[index] += elapsed * 30;
        caps[index] = Math.max(0, caps[index] - falls[index] * elapsed);
      }
      for (let row = 0; row < Math.round(heights[index]); row += 1) box(pen, x + index * 4, y + height - 1 - row, 3, 1, `hsl(${118 - row * 7.4} 85% 48%)`);
      if (caps[index] > 0.5) box(pen, x + index * 4, y + height - 1 - Math.round(caps[index]), 3, 1, '#c9cfe6');
    });
  };

  useFrame((now, elapsed) => {
    const pen = canvasRef.current?.getContext('2d');
    if (!pen) return;
    const { tracks, index, status } = useZicamp.getState();
    const setting = zicampSetting();
    const isPlaying = status === 'playing';
    metal(pen);
    relief(pen, 0, 0, WIDTH, HEIGHT, true);

    // Barre de titre : deux filets dorés de part et d'autre du nom.
    const name = 'ZICAMP';
    const from = Math.round((WIDTH - widthOf(name)) / 2);
    for (const y of [5, 8]) for (const [x, to] of [[21, from - 6], [from + widthOf(name) + 5, 242]]) relief(pen, x, y, to - x, 2, true, '#b98b34');
    writeDots(pen, name, from, 3, '#e8e2cc');
    stamp(pen, '..##./.##../####./..##./.##../##...', 8, 4, '#f0b93c');

    // L'afficheur : symbole, temps, spectre.
    relief(pen, SCREEN.x, SCREEN.y, SCREEN.width, SCREEN.height, false, '#04070a');
    stamp(pen, ICONS[isPlaying ? 'play' : status === 'paused' ? 'pause' : 'stop']!, 14, 24, isPlaying ? GREEN : '#c8a83a');
    const isShown = status === 'playing' || (status === 'paused' && now % 1 < 0.6);
    const at = shownPosition(held);
    const time = Math.floor(isLeft ? Math.max(0, duration() - at) : at);
    if (isLeft && isShown) box(pen, 26, 28, 5, 2, GREEN);
    [Math.floor(time / 600) % 10, Math.floor(time / 60) % 10, Math.floor((time % 60) / 10), time % 10].forEach((value, place) => digit(pen, isShown ? value : null, 34 + place * 12 + (place > 1 ? 6 : 0), 22));
    for (const y of [26, 31]) box(pen, 60, y, 2, 2, isShown ? GREEN : DIM);
    drawSound(pen, elapsed);

    // Le titre défile ; un réglage prend sa place un instant.
    relief(pen, TITLE.x - 4, SCREEN.y, 158, 12, false, '#04070a');
    const title = status === 'failed' ? t('missing') : `${index + 1}. ${captionOf(tracks[index])} (${clock(duration())})`;
    writeDots(pen, said() ?? marquee(title, TITLE.room, Math.floor(now * 5)), TITLE.x, TITLE.y + 1, GREEN);
    writeDots(pen, '192', 113, 35, GREEN);
    writeDots(pen, 'kb/s', 133, 35, LIGHT);
    writeDots(pen, '44', 165, 35, GREEN);
    writeDots(pen, 'kHz', 179, 35, LIGHT);
    writeDots(pen, setting.preset === 'phone' ? 'mono' : t('short.stereo'), 230, 35, isPlaying ? GREEN : EDGE);

    // Volume : du vert au rouge.
    relief(pen, VOLUME.x, VOLUME.y + 2, VOLUME.width, 6, false, `hsl(${120 - setting.volume * 118} 70% 32%)`);
    relief(pen, VOLUME.x + Math.round(setting.volume * (VOLUME.width - 14)), VOLUME.y, 14, VOLUME.height, true, '#6d7396');
    relief(pen, PLACE.x, PLACE.y, PLACE.width, PLACE.height, false, '#1d202e');
    if (duration() > 0 && status !== 'stopped') {
      const x = PLACE.x + 1 + Math.round((at / duration()) * (PLACE.width - 31));
      relief(pen, x, PLACE.y + 1, 29, PLACE.height - 2, true, '#b98b34');
      for (const line of [11, 14, 17]) box(pen, x + line, PLACE.y + 3, 1, PLACE.height - 6, '#6e4f17');
    }

    const lit: Partial<Record<ButtonId, boolean>> = { shuffle: setting.isShuffled, repeat: setting.isRepeated, equalizer: setting.showsEqualizer, list: setting.showsList };
    for (const [id, [x, y, width, height]] of Object.entries(BUTTONS) as [ButtonId, number[]][]) {
      if (id === 'menu') continue;
      const isDown = pressed === id;
      relief(pen, x, y, width, height, !isDown, isDown ? '#4a4f6c' : id === 'minimize' || id === 'close' ? FACE : '#7c83a8');
      const icon = ICONS[id];
      const nudge = isDown ? 1 : 0;
      if (icon) {
        const [columns, rows] = [icon.indexOf('/'), icon.split('/').length];
        stamp(pen, icon, x + Math.floor((width - columns) / 2) + nudge, y + Math.floor((height - rows) / 2) + nudge, id === 'minimize' || id === 'close' ? LIGHT : '#1a1c28');
      } else {
        const label = t(`short.${id}`);
        box(pen, x + 3 + nudge, y + Math.floor(height / 2) - 1 + nudge, 3, 3, lit[id] ? '#4dff5c' : '#2c3145');
        writeDots(pen, label, x + 8 + nudge, y + Math.floor((height - 7) / 2) + nudge, '#1a1c28');
      }
    }

    // La marmotte hoche la tête sur les graves.
    const mood: Mood = !isPlaying ? 'asleep' : tracks[index]?.path === MARMOT && at > 1.2 && at < 1.7 ? 'whistling' : 'awake';
    const nod = isPlaying && bass() > 0.55 ? 1 : 0;
    drawMarmot(pen, 251, 106 - MARMOT_SIZE + nod, mood);
    if (!isPlaying && now % 2 < 1.3) writeDots(pen, 'z', 266, 82, LIGHT);
  });

  return (
    <div className={styles.body} onContextMenu={onMenu} data-drag-window="">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      {(Object.keys(BUTTONS) as ButtonId[]).map((id) => {
        const [left, top, width, height] = BUTTONS[id];
        return (
          <button
            key={id}
            type="button"
            style={{ left, top, width, height }}
            aria-label={t(id)}
            title={t(id)}
            onClick={actions[id]}
            onPointerDown={() => setPressed(id)}
            onPointerUp={() => setPressed(null)}
            onPointerLeave={() => setPressed(null)}
          />
        );
      })}
      <button type="button" style={{ left: 32, top: 20, width: 60, height: 18 }} aria-label={t('time')} title={t('time')} onClick={() => setIsLeft(!isLeft)} />
      <button type="button" style={{ left: BARS.x, top: BARS.y, width: 76, height: BARS.height }} aria-label={t('display')} title={t('display')} onClick={() => setShows(shows === 'bars' ? 'wave' : shows === 'wave' ? 'nothing' : 'bars')} />
      <VolumeSlider style={{ left: VOLUME.x, top: VOLUME.y, width: VOLUME.width, height: VOLUME.height }} />
      <PositionSlider held={held} style={{ left: PLACE.x, top: PLACE.y, width: PLACE.width, height: PLACE.height }} />
    </div>
  );
};
