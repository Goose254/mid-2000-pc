import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './washer.module.scss';

import { useWindowsStore } from '@/common/stores/windowsStore';
import { tried } from '@/common/tips/triedStore';
import { getWorkArea } from '@/common/utils/workArea';
import { burst, tone } from '../../sound';
import { writeDots } from '../dots';
import { LOOK_SIZES, LookProps } from '../look';
import { Held, shownPosition, useFrame } from '../frame';
import { PositionSlider, VolumeSlider } from '../Sliders';
import { captionOf, changeZicamp, duration, play, said, say, stop, toggle, useZicamp, useZicampSetting, zicampSetting } from '../player';
import { bass, waveform } from '../spectrum';
import { clock, marquee } from '../text';
import { Cycle, Drum, LOST, RADIUS } from './drum';

const SCREEN = { width: 110, height: 28, room: 17 };
/** Tours par minute que promet le bouton de l'essorage, à fond. */
const FASTEST = 1400;
/** Au-delà, la machine ne tient plus en place. */
const WALKING = 0.93;
/** Un tour complet du bouton des programmes en compte au moins autant. */
const FEWEST_PROGRAMS = 8;

/** Le cycle d'un morceau, comme sur une vraie machine : la part du morceau où commence chaque phase. */
const PHASES: [from: number, id: 'soak' | 'wash' | 'rinse' | 'spin', cycle: Cycle][] = [
  [0, 'soak', { water: 0.3, speed: 1.9 }],
  [0.14, 'wash', { water: 0.36, speed: 2.5 }],
  [0.66, 'rinse', { water: 0.5, speed: 2.1 }],
  [0.86, 'spin', { water: 0, speed: 17 }],
];

const turnOf = (event: React.PointerEvent): number => {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  return ((Math.atan2(event.clientX - left - width / 2, top + height / 2 - event.clientY) * 180) / Math.PI + 360) % 360;
};

/** Le lave-linge : un programme par morceau, le linge en musique, et l'essorage à mille quatre cents tours. */
export const Washer: React.FC<LookProps> = ({ windowId, onMenu, onOpen, onToggleSide, onMinimize, onClose }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const { volume, isShuffled, isRepeated, showsList, showsEqualizer } = useZicampSetting((setting) => setting);
  const index = useZicamp((state) => state.index);
  const status = useZicamp((state) => state.status);
  const hasEnded = useZicamp((state) => state.hasEnded);
  const tracks = useZicamp((state) => state.tracks);
  const isOn = status === 'playing';
  const [picked, setPicked] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drumRef = useRef<HTMLCanvasElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const held: Held = useRef<number | null>(null);
  const spinGrip = useRef<number | null>(null);
  const [drum] = useState(() => new Drum());
  const walk = useRef({ way: Math.random() < 0.5 ? 0 : Math.PI, wasLoud: false, walked: 0, isHeld: false });

  const programs = Math.max(FEWEST_PROGRAMS, tracks.length);
  const names = t('washer.programs', { returnObjects: true }) as unknown as string[];
  const nameOf = (track: number) => names[track % names.length];

  // Fini : trois bips, et une chaussette de moins.
  useEffect(() => {
    if (!hasEnded) return;
    [0, 0.4, 0.8].forEach((at) => tone(2050, 0.16, 0.22, at, 2050, 'square'));
    drum.garments = drum.garments.filter(({ id }) => id !== LOST);
  }, [hasEnded, drum]);

  // La machine ne marche pas dans la main de qui la tient.
  useEffect(() => {
    const body = bodyRef.current;
    const hold = () => void (walk.current.isHeld = true);
    const release = () => void (walk.current.isHeld = false);
    body?.addEventListener('pointerdown', hold);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    return () => {
      body?.removeEventListener('pointerdown', hold);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
  }, []);

  /** Un bond de côté à chaque coup de grosse caisse, et demi-tour au bord de l'écran. */
  const hop = (strength: number) => {
    const state = walk.current;
    const { windows, setWindowPosition } = useWindowsStore.getState();
    const place = windows.find(({ id }) => id === windowId);
    if (!place || place.isMinimized || state.isHeld) return;
    const area = getWorkArea();
    state.way += (Math.random() - 0.5) * 0.9;
    const reach = 5 + strength * 9;
    const x = place.position.x + Math.cos(state.way) * reach;
    const y = place.position.y + Math.sin(state.way) * reach * 0.6;
    const [mostX, mostY] = [area.width - place.size.width, area.height - place.size.height];
    if (x < 0 || x > mostX) state.way = Math.PI - state.way;
    if (y < 0 || y > mostY) state.way = -state.way;
    if (x < 0 || x > mostX || y < 0 || y > mostY) burst('lowpass', 260, 0.5, 0.12);
    setWindowPosition(windowId, { x: Math.round(Math.min(mostX, Math.max(0, x))), y: Math.round(Math.min(Math.max(0, mostY), Math.max(0, y))) });
    state.walked += reach;
    if (state.walked > 160) tried('skins-essorage');
  };

  useFrame((now, elapsed) => {
    const [pen, water] = [canvasRef.current?.getContext('2d'), drumRef.current?.getContext('2d')];
    if (!pen || !water || !drumRef.current || !canvasRef.current) return;
    const length = duration();
    const at = shownPosition(held);
    const share = length > 0 ? at / length : 0;
    const [, phase, cycle] = [...PHASES].reverse().find(([from]) => share >= from) ?? PHASES[0];
    const loud = isOn ? bass() : 0;

    // Un vrai tambour change de sens de temps en temps.
    const way = phase === 'spin' || Math.floor(at / 6) % 2 === 0 ? 1 : -1;
    drum.step(elapsed, isOn ? { water: cycle.water, speed: way * (cycle.speed + (phase === 'spin' ? 0 : loud * 0.9)) } : { water: status === 'stopped' ? 0 : cycle.water, speed: 0 }, loud > 0.66 && phase !== 'spin' ? loud - 0.5 : 0);
    const ratio = window.devicePixelRatio || 1;
    const side = Math.round(RADIUS * 2 * ratio);
    if (drumRef.current.width !== side) drumRef.current.width = drumRef.current.height = side;
    water.setTransform(ratio, 0, 0, ratio, side / 2, side / 2);
    drum.draw(water, now, waveform(24), isOn || status === 'loading');

    // L'écran : le programme et le titre, puis la phase et le temps qui reste.
    const [width, height] = [SCREEN.width, SCREEN.height].map((size) => Math.round(size * ratio));
    if (canvasRef.current.width !== width || canvasRef.current.height !== height) [canvasRef.current.width, canvasRef.current.height] = [width, height];
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.fillStyle = '#0d3b45';
    pen.fillRect(0, 0, SCREEN.width, SCREEN.height);
    const current = useZicamp.getState();
    const track = picked ?? current.index;
    const title = current.status === 'failed' ? t('missing') : hasEnded ? t('washer.lost') : `${nameOf(track)} - ${captionOf(current.tracks[track])}`;
    writeDots(pen, said() ?? marquee(title, SCREEN.room, Math.floor(now * 5)), 4, 4, '#8df5e8');
    const label = hasEnded ? t('washer.done') : current.status === 'stopped' ? t('washer.ready') : current.status === 'paused' ? (now % 1 < 0.6 ? t('washer.paused') : '') : t(`washer.${phase}`);
    writeDots(pen, label, 4, 15, '#56b9b2');
    if (current.status !== 'stopped') writeDots(pen, clock(length - at).padStart(5), SCREEN.width - 34, 15, '#8df5e8');
    pen.fillStyle = '#1d6a73';
    pen.fillRect(4, 24, SCREEN.width - 8, 1.5);
    pen.fillStyle = '#8df5e8';
    pen.fillRect(4, 24, (SCREEN.width - 8) * share, 1.5);

    // À fond, elle vibre ; sur les temps forts, elle avance.
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rage = isOn && !isCalm ? Math.max(0, (zicampSetting().volume - 0.8) / 0.2) : 0;
    const force = rage * (0.35 + loud * 1.5) + (isOn && !isCalm && phase === 'spin' ? 0.5 : 0);
    bodyRef.current?.style.setProperty('transform', force > 0.02 ? `translate(${(Math.sin(now * 71) * force * 1.5).toFixed(2)}px, ${(-Math.abs(Math.sin(now * 53)) * force * 1.6).toFixed(2)}px) rotate(${(Math.sin(now * 47) * force * 0.5).toFixed(3)}deg)` : '');
    const isLoud = loud > 0.62;
    if (isLoud && !walk.current.wasLoud && !isCalm && isOn && zicampSetting().volume >= WALKING) hop(loud);
    walk.current.wasLoud = isLoud;
  });

  // --- Les boutons --------------------------------------------------------------

  const click = () => burst('bandpass', 1500, 0.35, 0.03);
  const pick = (event: React.PointerEvent) => {
    const place = Math.round((turnOf(event) / 360) * programs) % programs;
    const track = Math.min(place, tracks.length - 1);
    if (track === picked || track < 0) return;
    click();
    setPicked(track);
  };
  const spin = (event: React.PointerEvent) => {
    if (spinGrip.current === null) return;
    // De 0 (en bas à gauche) à 1400 (en bas à droite).
    const angle = (turnOf(event) + 180) % 360;
    const next = Math.min(1, Math.max(0, (angle - 45) / 270));
    if (Math.abs(next - zicampSetting().volume) > 0.5) return;
    changeZicamp({ volume: next });
    say(t('washer.rpm', { rpm: Math.round((next * FASTEST) / 50) * 50 }));
  };
  const openDoor = () => {
    if (isOn || status === 'loading') {
      tone(300, 0.2, 0.12, 0, 260, 'square');
      say(t('washer.locked'));
      return;
    }
    burst('lowpass', 700, 0.6, 0.09);
    setIsOpen(true);
    setTimeout(() => {
      setIsOpen(false);
      onOpen();
    }, 420);
  };

  const shown = picked ?? index;
  const button = (label: string, onClick: () => void, isLit = false, title = label) => (
    <button
      type="button"
      aria-pressed={isLit}
      title={title}
      aria-label={title}
      onClick={() => {
        click();
        onClick();
      }}
    >
      <i />
      {label}
    </button>
  );

  return (
    <div ref={bodyRef} className={styles.machine} style={{ width: LOOK_SIZES.washer.width }} onContextMenu={onMenu} data-drag-window="">
      <button type="button" className={styles.drawer} aria-pressed={showsList} title={t('list')} aria-label={t('list')} onClick={() => { burst('lowpass', 500, 0.4, 0.12); onToggleSide('list'); }}>
        <b>VEDOTTE</b>
        <span>I &nbsp; ✿ &nbsp; II</span>
      </button>
      <div className={styles.screen}>
        <canvas ref={canvasRef} aria-hidden="true" />
        <PositionSlider held={held} className={styles.place} />
      </div>
      <div className={styles.buttons}>
        {button(t('washer.start'), toggle, isOn, isOn ? t('pause') : t('play'))}
        {button(t('washer.stop'), () => stop(), false, t('stop'))}
        {button(t('washer.mixed'), () => changeZicamp({ isShuffled: !isShuffled }), isShuffled, t('shuffle'))}
        {button(t('washer.again'), () => changeZicamp({ isRepeated: !isRepeated }), isRepeated, t('repeat'))}
      </div>
      <div
        className={styles.program}
        role="slider"
        tabIndex={0}
        aria-label={t('washer.program')}
        aria-valuemin={1}
        aria-valuemax={Math.max(1, tracks.length)}
        aria-valuenow={shown + 1}
        aria-valuetext={`${nameOf(shown)}, ${captionOf(tracks[shown])}`}
        title={t('washer.program')}
        style={{ '--turned': `${(shown / programs) * 360}deg` } as React.CSSProperties}
        onPointerDown={(event) => {
          event.stopPropagation();
          walk.current.isHeld = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          pick(event);
        }}
        onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && pick(event)}
        onPointerUp={() => {
          if (picked !== null) play(picked);
          setPicked(null);
        }}
        onKeyDown={(event) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
          if (!by || tracks.length === 0) return;
          event.preventDefault();
          click();
          play((index + by + tracks.length) % tracks.length);
        }}
      >
        {Array.from({ length: programs }, (_, place) => <u key={place} data-empty={place >= tracks.length || undefined} style={{ transform: `rotate(${(place / programs) * 360}deg)` }}><s style={{ transform: `rotate(${(-place / programs) * 360}deg)` }}>{programs <= 12 || place % 2 === 0 ? place + 1 : ''}</s></u>)}
        <i />
      </div>
      <div
        className={styles.spin}
        title={t('volume')}
        style={{ '--turned': `${volume * 270 - 135}deg` } as React.CSSProperties}
        onPointerDown={(event) => {
          event.stopPropagation();
          walk.current.isHeld = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          spinGrip.current = volume;
        }}
        onPointerMove={spin}
        onPointerUp={() => void (spinGrip.current = null)}
      >
        <VolumeSlider className={styles.spinInput} />
        <i />
        <span>{t('washer.spinShort')}</span>
      </div>
      <div className={styles.caption}>
        <button type="button" aria-label={t('minimize')} title={t('minimize')} onClick={onMinimize}>_</button>
        <button type="button" aria-label={t('close')} title={t('close')} onClick={onClose}>×</button>
      </div>
      <div className={styles.port}>
        <canvas ref={drumRef} className={styles.drum} aria-hidden="true" />
        <button type="button" className={styles.door} data-open={isOpen || undefined} aria-label={t('open')} title={t('open')} onClick={openDoor}>
          <span />
        </button>
      </div>
      <button type="button" className={styles.hatch} aria-pressed={showsEqualizer} title={t('equalizer')} aria-label={t('equalizer')} onClick={() => { click(); onToggleSide('equalizer'); }}>
        {t('washer.filter')}
      </button>
      <button type="button" className={styles.more} aria-label={t('menu')} title={t('menu')} onClick={onMenu}>▼</button>
    </div>
  );
};
