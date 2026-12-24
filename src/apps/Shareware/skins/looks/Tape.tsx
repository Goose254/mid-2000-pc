import React, { memo, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './tape.module.scss';

import { tried } from '@/common/tips/triedStore';
import { burst, tone } from '../../sound';
import { handwrite } from '../handwriting';
import type { LookProps } from '../look';
import { Held, shownPosition, useFrame } from '../frame';
import { PositionSlider, VolumeSlider } from '../Sliders';
import { captionOf, duration, flip, pause, play, seek, step, stop, useZicamp, useZicampSetting } from '../player';
import { HUB, radiusAt, REELS, ROLLERS, secondsFor, tapePath, turnsAt } from './reels';

/** Place laissée à l'écriture sur l'étiquette, taille d'une lettre, et lignes. */
const ROOM = 286;
const [UNIT, SMALLEST] = [0.82, 0.58];
const ROWS = [43, 65, 87];
/** Chemin que fait la pointe du stylo en une seconde. */
const PEN_SPEED = 620;

interface Line {
  text: string;
  isSophie?: boolean;
}
interface Sticker {
  /** Étiquettes déjà collées dessous. */
  under: number;
  lines: Line[];
}

/** Un nouveau titre barre l'ancien ; quand il n'y a plus de place, on colle une étiquette par-dessus. */
const relabel = (sticker: Sticker, text: string): Sticker => {
  const { under, lines } = sticker;
  if (lines[lines.length - 1]?.text === text) return sticker;
  return lines.length < ROWS.length ? { under, lines: [...lines, { text }] } : { under: under + 1, lines: [{ text }] };
};

/** Une ligne écrite à la main, sous les yeux de qui regarde. */
const Handwriting: React.FC<{ line: Line; y: number; isCrossed: boolean; delay: number }> = memo(({ line, y, isCrossed, delay }) => {
  const { strokes, width, unit } = useMemo(() => {
    let { text } = line;
    let written = handwrite(text, line.isSophie);
    while (written.width * SMALLEST > ROOM && text.length > 4) {
      text = text.slice(0, -2);
      written = handwrite(`${text.trimEnd()}...`, line.isSophie);
    }
    return { ...written, unit: Math.min(UNIT, ROOM / written.width) };
  }, [line]);
  let at = delay;
  return (
    <g className={line.isSophie ? styles.sophie : styles.maxime} transform={`translate(84 ${y}) scale(${unit})`}>
      {strokes.map(({ d, length }, index) => {
        const start = at;
        at += length / PEN_SPEED;
        return <path key={index} d={d} pathLength={1} style={{ animationDelay: `${start.toFixed(2)}s`, animationDuration: `${(length / PEN_SPEED).toFixed(2)}s` }} />;
      })}
      {isCrossed && <path className={styles.crossed} d={`M-4 -5Q${width * 0.2} -10 ${width * 0.42} -5T${width + 5} -7`} pathLength={1} />}
    </g>
  );
});

/** Un claquement de touche de magnétophone. */
const clack = (isHeavy = true): void => {
  burst('bandpass', 1700, isHeavy ? 0.5 : 0.25, 0.035);
  tone(170, isHeavy ? 0.3 : 0.12, 0.07, 0.004, 70);
};

/** La cassette de Sophie, transparente : la bande passe d'une bobine à l'autre, au stylo près. */
export const Tape: React.FC<LookProps> = ({ windowId, onMenu, onOpen, onToggleSide, onMinimize, onClose }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const { volume, showsList, showsEqualizer } = useZicampSetting((setting) => setting);
  const status = useZicamp((state) => state.status);
  const isReversed = useZicamp((state) => state.isReversed);
  const caption = useZicamp(({ tracks, index }) => captionOf(tracks[index]));
  // La face B se lit à l'envers : le titre aussi.
  const title = isReversed ? [...caption].reverse().join('') : caption;
  const [sticker, write] = useReducer(relabel, null, (): Sticker => ({ under: 0, lines: [{ text: t('tape.sophie'), isSophie: true }] }));
  const [flipping, setFlipping] = useState<'out' | 'in' | null>(null);
  const [pencil, setPencil] = useState<number | null>(null);
  const held: Held = useRef<number | null>(null);
  const grip = useRef({ angle: 0, turned: 0, wasPlaying: false });
  const reelRefs = [useRef<SVGGElement>(null), useRef<SVGGElement>(null)];
  const packRefs = [useRef<SVGCircleElement>(null), useRef<SVGCircleElement>(null)];
  const tapeRef = useRef<SVGPathElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const needleRef = useRef<HTMLElement>(null);
  const zero = useRef(0);
  const paint = `${windowId}-bande`;

  useEffect(() => {
    if (title) write(title);
  }, [title]);

  /** Part de la bande sur chaque bobine, telle qu'on la voit de cette face. */
  const shares = (): [number, number] => {
    const share = duration() > 0 ? shownPosition(held) / duration() : 0;
    return isReversed ? [share, 1 - share] : [1 - share, share];
  };

  useFrame(() => {
    const parts = shares();
    const sizes = parts.map(radiusAt);
    parts.forEach((share, reel) => {
      // Les deux bobines tournent dans le même sens : l'une se vide, l'autre se remplit.
      const angle = turnsAt(share, duration()) * (reel === 0 ? 1 : -1);
      reelRefs[reel].current?.setAttribute('transform', `translate(${REELS[reel].join(' ')}) rotate(${angle.toFixed(1)})`);
      packRefs[reel].current?.setAttribute('r', sizes[reel].toFixed(1));
    });
    tapeRef.current?.setAttribute('d', tapePath(sizes[0], sizes[1]));
    const turns = turnsAt(parts[1], duration()) / 120;
    counterRef.current?.style.setProperty('--count', String((((turns - zero.current) % 1000) + 1000) % 1000));
    needleRef.current?.style.setProperty('left', `${(duration() > 0 ? shownPosition(held) / duration() : 0) * 100}%`);
  });

  // --- Le crayon dans la bobine -------------------------------------------------

  const angleAt = (event: React.PointerEvent): number => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    return (Math.atan2(event.clientY - top - height / 2, event.clientX - left - width / 2) * 180) / Math.PI;
  };
  const insert = (event: React.PointerEvent, reel: number) => {
    if (event.button !== 0 || status === 'stopped' || status === 'loading' || duration() === 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = shownPosition(held);
    grip.current = { angle: angleAt(event), turned: 0, wasPlaying: status === 'playing' };
    pause(0.2);
    setPencil(reel);
  };
  const wind = (event: React.PointerEvent, reel: number) => {
    if (pencil !== reel || held.current === null) return;
    const angle = angleAt(event);
    const delta = ((angle - grip.current.angle + 540) % 360) - 180;
    // Un petit cran à chaque dent du moyeu.
    if (Math.floor(angle / 60) !== Math.floor(grip.current.angle / 60)) burst('bandpass', 2600, 0.12, 0.018);
    grip.current.angle = angle;
    grip.current.turned += Math.abs(delta);
    if (grip.current.turned > 360) tried('skins-crayon');
    const seconds = secondsFor(-delta, radiusAt(shares()[reel])) * (isReversed ? -1 : 1);
    held.current = Math.min(duration(), Math.max(0, held.current + seconds));
  };
  const remove = () => {
    if (pencil === null) return;
    setPencil(null);
    if (held.current !== null) seek(held.current);
    held.current = null;
    if (grip.current.wasPlaying) play(undefined, true);
  };

  const turnOver = () => {
    if (flipping) return;
    clack();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) flip();
    else setFlipping('out');
    tried('skins-envers');
  };

  const isPlaying = status === 'playing' || status === 'loading';
  const key = (label: string, face: React.ReactNode, onClick: () => void, isDown = false) => (
    <button
      type="button"
      className={styles.key}
      aria-label={label}
      aria-pressed={isDown}
      title={label}
      onClick={() => {
        clack();
        onClick();
      }}
    >
      {face}
    </button>
  );

  return (
    <div className={styles.recorder} onContextMenu={onMenu}>
      <div
        className={styles.cassette}
        data-drag-window=""
        data-flipping={flipping ?? undefined}
        onAnimationEnd={({ target, currentTarget }) => {
          if (target !== currentTarget) return;
          if (flipping === 'out') flip();
          setFlipping(flipping === 'out' ? 'in' : null);
        }}
      >
        <svg viewBox="0 0 420 266" aria-hidden="true">
          <defs>
            <radialGradient id={paint} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2.4" spreadMethod="repeat">
              <stop offset="0" stopColor="#2a1b14" />
              <stop offset="0.6" stopColor="#3d291e" />
              <stop offset="1" stopColor="#2a1b14" />
            </radialGradient>
          </defs>
          <path className={styles.path} ref={tapeRef} />
          {ROLLERS.map(({ x, y, radius }) => (
            <g key={x} className={styles.roller}>
              <circle cx={x} cy={y} r={radius} />
              <circle cx={x} cy={y} r={2} />
            </g>
          ))}
          <path className={styles.spring} d="M150 240Q210 252 270 240" />
          <rect className={styles.felt} x="197" y="241" width="26" height="6" rx="1" />
          {REELS.map(([x, y], reel) => (
            <React.Fragment key={x}>
              <g ref={reelRefs[reel]} transform={`translate(${x} ${y})`}>
                <circle ref={packRefs[reel]} r={HUB} fill={`url(#${paint})`} />
                <path className={styles.hub} fillRule="evenodd" d="M44 0A44 44 0 1 1-44 0A44 44 0 1 1 44 0ZM21 0A21 21 0 1 0-21 0A21 21 0 1 0 21 0Z" />
                <circle className={styles.groove} r={37} />
                <circle className={styles.groove} r={27} />
                <path className={styles.clip} d="M-7-43.5L-4.5-34h9L7-43.5" />
                {[0, 60, 120, 180, 240, 300].map((angle) => <rect key={angle} className={styles.tooth} x={-2.6} y={-22} width={5.2} height={8.5} rx={1} transform={`rotate(${angle})`} />)}
                {pencil === reel ? (
                  <g className={styles.pencil}>
                    <path d="M12.5 0L6.2 10.8L-6.2 10.8L-12.5 0L-6.2-10.8L6.2-10.8Z" />
                    <circle r="7.4" />
                    <circle r="2.4" />
                  </g>
                ) : (
                  <path className={styles.spindle} d="M8 0A8 8 0 0 1-4 6.9L-6.5 11.3L-9.1 9.8L-6.6 5.4A8 8 0 0 1-6.6-5.4L-9.1-9.8L-6.5-11.3L-4-6.9A8 8 0 0 1 7.8-1.5H13V1.5H7.8Z" />
                )}
              </g>
              {/* La lumière ne tourne pas avec la bobine. */}
              <path className={styles.sheen} d="M0-43L22-90A93 93 0 0 1 44-82L20-38ZM0 43L-22 90A93 93 0 0 1-44 82L-20 38Z" transform={`translate(${x} ${y})`} />
            </React.Fragment>
          ))}

          {/* La coque de devant. */}
          <path className={styles.bulge} d="M96 207H324L341 265H79Z" />
          {[138, 282].map((x) => <circle key={x} className={styles.hole} cx={x} cy={230} r={7} />)}
          {[172, 248].map((x) => <rect key={x} className={styles.hole} x={x - 5} y={225} width={10} height={10} rx={2} />)}
          {([[17, 17], [403, 17], [17, 249], [403, 249], [210, 217]] as const).map(([x, y], index) => (
            <g key={index} className={styles.screw} transform={`translate(${x} ${y}) rotate(${index * 37})`}>
              <circle r="5" />
              <path d="M-3 0H3M0-3V3" />
            </g>
          ))}
          <path className={styles.shine} d="M60 6H150L70 260H-20Z" />
          {Array.from({ length: Math.min(3, sticker.under) }, (_, layer) => (
            <rect key={layer} className={styles.older} x="40" y="12" width="340" height="86" rx="3" transform={`rotate(${[1.1, -0.9, 0.6][layer]} 210 55)`} />
          ))}
          <g key={sticker.under} className={sticker.under > 0 ? styles.fresh : undefined}>
            <rect className={styles.paper} x="40" y="12" width="340" height="86" rx="3" />
            <path className={styles.band} d="M43 12H377A3 3 0 0 1 380 15V25H40V15A3 3 0 0 1 43 12Z" />
            <text className={styles.make} x="84" y="22">BAFFE</text>
            <text className={styles.kind} x="126" y="22">FERRO EXTRA I</text>
            <text className={styles.kind} x="372" y="22" textAnchor="end">C 60</text>
            {ROWS.map((y) => <path key={y} className={styles.rule} d={`M80 ${y + 3}H372`} />)}
            {sticker.lines.map((line, row) => (
              <Handwriting key={row} line={line} y={ROWS[row]} isCrossed={row < sticker.lines.length - 1} delay={line.isSophie ? -60 : row > 0 || sticker.under > 0 ? 0.45 : 0} />
            ))}
          </g>
        </svg>
        <button type="button" className={styles.letter} aria-label={t('tape.flip')} title={t('tape.flip')} onClick={turnOver}>
          {isReversed ? 'B' : 'A'}
        </button>
        {REELS.map(([x, y], reel) => (
          <span
            key={x}
            className={styles.reel}
            style={{ left: x - HUB, top: y - HUB }}
            title={t('tape.pencil')}
            onPointerDown={(event) => insert(event, reel)}
            onPointerMove={(event) => wind(event, reel)}
            onPointerUp={remove}
            onPointerCancel={remove}
          />
        ))}
      </div>
      <div className={styles.deck} data-drag-window="">
        <span className={styles.counter} ref={counterRef} aria-hidden="true">
          {[100, 10, 1].map((unit) => <i key={unit} style={{ '--unit': unit } as React.CSSProperties}><b>{'0123456789012'.split('').join('\n')}</b></i>)}
        </span>
        <button
          type="button"
          className={styles.reset}
          aria-label={t('tape.reset')}
          title={t('tape.reset')}
          onClick={() => {
            clack(false);
            zero.current = turnsAt(shares()[1], duration()) / 120;
          }}
        />
        <div className={styles.ruler}>
          <i ref={needleRef} />
          <PositionSlider held={held} className={styles.place} />
        </div>
        <div className={styles.keys}>
          {key(t('previous'), '◄◄', () => step(-1))}
          {key(t('play'), '►', () => play(undefined, true), isPlaying || status === 'paused')}
          {key(t('next'), '►►', () => step(1))}
          {key(t('pause'), '❚❚', () => (status === 'paused' ? play(undefined, true) : pause(0.25)), status === 'paused')}
          {key(status === 'stopped' ? t('open') : t('stop'), status === 'stopped' ? '▲' : '■', () => (status === 'stopped' ? onOpen() : stop(0.35)))}
        </div>
        <div className={styles.wheel} style={{ '--turned': `${volume * 60}px` } as React.CSSProperties}>
          <VolumeSlider className={styles.wheelInput} />
          <span aria-hidden="true">{(volume * 10).toFixed(0)}</span>
        </div>
        <div className={styles.small}>
          <button type="button" aria-pressed={showsList} title={t('list')} onClick={() => onToggleSide('list')}>{t('short.list')}</button>
          <button type="button" aria-pressed={showsEqualizer} title={t('equalizer')} onClick={() => onToggleSide('equalizer')}>{t('short.equalizer')}</button>
          <button type="button" title={t('menu')} aria-label={t('menu')} onClick={onMenu}>▼</button>
        </div>
        <div className={styles.caption}>
          <button type="button" aria-label={t('minimize')} title={t('minimize')} onClick={onMinimize}>_</button>
          <button type="button" aria-label={t('close')} title={t('close')} onClick={onClose}>×</button>
        </div>
      </div>
    </div>
  );
};
