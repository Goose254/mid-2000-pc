import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './minitel.module.scss';

import { tried } from '@/common/tips/triedStore';
import { useWindowsStore } from '@/common/stores/windowsStore';
import { systemDate } from '@/common/utils/systemClock';
import { burst, tone } from '../../sound';
import { handwrite } from '../handwriting';
import type { LookProps } from '../look';
import { Held, shownPosition, useFrame } from '../frame';
import { PositionSlider, VolumeSlider } from '../Sliders';
import { duration, isRunning, MARMOT, pause, play, said, seek, step, toggle, useZicamp, useZicampSetting } from '../player';
import { levels } from '../spectrum';
import { clock } from '../text';
import { Doily } from './Doily';
import { ANSWER_ROW, INPUT_ROW, pageOf, PER_SHEET, PRICE, View } from './service';
import { COLUMNS, drawMark, greyOf, Page, ROWS, SCREEN_SIZE, Style } from './videotex';

/** Cases par seconde. Une vraie ligne en passait 120 ; Maxime a soudoyé la sienne. */
const LINE_SPEED = 330;
const DIAL_MS = 2900;
/** Mamie attend un appel à partir de cette heure, et décroche au bout de tant de secondes. */
const [EVENING, PATIENCE, CALL_SECONDS] = [19, 75, 2.4];
const [LETTERS, DIGITS] = [['AZERTYUIOP', 'QSDFGHJKLM', "WXCVBN'-?."], ['123', '456', '789', '*0#']];
const SPECTRUM = { row: 8, rows: 10, column: 1, count: 38 };
const BAND = { row: 19, column: 7, cells: 27 };

type FunctionKey = 'sommaire' | 'annulation' | 'retour' | 'repetition' | 'guide' | 'correction' | 'suite' | 'envoi' | 'connexion';
const FUNCTIONS: [FunctionKey, string][] = [
  ['sommaire', 'SOMMAIRE'],
  ['annulation', 'ANNULATION'],
  ['retour', 'RETOUR'],
  ['repetition', 'RÉPÉTITION'],
  ['guide', 'GUIDE'],
  ['correction', 'CORRECTION'],
  ['suite', 'SUITE'],
  ['envoi', 'ENVOI'],
];
/** Les mêmes touches, sur le clavier de l'ordinateur. */
const SHORTCUTS: Record<string, FunctionKey> = { Enter: 'envoi', Backspace: 'correction', Escape: 'annulation', PageDown: 'suite', PageUp: 'retour', Home: 'sommaire' };

const tick = (): void => burst('bandpass', 2300, 0.2, 0.02);
const beep = (): void => tone(1050, 0.12, 0.14, 0, 1050, 'square');
/** La numérotation, puis les deux modems qui se cherchent. */
const dialTones = (): void => {
  const pairs: [number, number][] = [[697, 1477], [770, 1477], [697, 1209], [770, 1336]];
  tone(440, 0.12, 0.45);
  pairs.forEach((pair, index) => pair.forEach((frequency) => tone(frequency, 0.12, 0.12, 0.55 + index * 0.17)));
  tone(1300, 0.14, 0.7, 1.5, 1300, 'triangle');
  Array.from({ length: 14 }, (_, index) => tone(index % 3 ? 2100 : 1300, 0.1, 0.05, 2.1 + index * 0.045, index % 3 ? 2100 : 1300, 'triangle'));
  burst('bandpass', 1800, 0.14, 0.6, 2.15);
};

/** Le mot de Mamie Josette, collé sur l'appareil. */
const Note: React.FC<{ text: string }> = ({ text }) => (
  <svg className={styles.note} viewBox="0 0 74 74" aria-hidden="true">
    <path d="M0 0H74V74H0Z" />
    {text.split('\n').map((line, row) => {
      const { strokes, width } = handwrite(line);
      const unit = Math.min(0.5, 62 / width);
      return (
        <g key={row} transform={`translate(${row === 3 ? 66 - width * unit : 7} ${17 + row * 16}) scale(${unit})`}>
          {strokes.map(({ d }, index) => <path key={index} d={d} />)}
        </g>
      );
    })}
  </svg>
);

/** Le Minitel de Mamie Josette : 3615 ZICAMP, une lettre après l'autre, et l'addition qui monte. */
export const Minitel: React.FC<LookProps> = ({ windowId, isBusy, onMenu, onToggleSide, onMinimize, onClose }) => {
  const { t } = useTranslation('Shareware', { keyPrefix: 'skins' });
  const { showsList, showsEqualizer } = useZicampSetting((setting) => setting);
  const index = useZicamp((state) => state.index);
  const count = useZicamp((state) => state.tracks.length);
  const [view, setView] = useState<View>({ name: 'home', sheet: 0 });
  const [copy, setCopy] = useState(0);
  const [input, setInput] = useState('');
  const [answer, setAnswer] = useState({ text: '', at: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const held: Held = useRef<number | null>(null);
  const line = useRef({ page: null as Pick<Page, 'marks'> | null, sent: 0, since: performance.now() / 1000, drawn: new Map<string, string>(), calledAt: 0, resumes: false });

  // Une page ne se refait que quand on en change : elle s'écrit lettre par lettre.
  const page = useMemo(() => ({ ...pageOf(view, useZicamp.getState().tracks, (key, values) => t(key, values ?? {})), copy, count }), [view, copy, count, t]);

  const say = useCallback((text: string) => setAnswer({ text, at: performance.now() / 1000 }), []);

  // Un nouveau morceau ouvre sa page.
  const shown = useRef(index);
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    setView((old) => (old.name === 'end' || old.name === 'dial' ? old : { name: 'track', index }));
  }, [index]);

  // La ligne sonne, puis le service répond.
  useEffect(() => {
    if (view.name !== 'dial') return;
    dialTones();
    const timer = setTimeout(() => {
      Object.assign(line.current, { since: performance.now() / 1000, calledAt: 0 });
      setView({ name: 'home', sheet: 0 });
      if (line.current.resumes) play();
    }, DIAL_MS);
    return () => clearTimeout(timer);
  }, [view]);

  const comma = t('minitel.comma');
  const ask = t('minitel.ask');
  useFrame((now, elapsed) => {
    const pen = canvasRef.current?.getContext('2d');
    if (!pen) return;
    const state = line.current;
    const { drawn } = state;
    if (state.page !== page) {
      Object.assign(state, { page, sent: 0 });
      drawn.clear();
      pen.fillStyle = greyOf(0);
      pen.fillRect(0, 0, SCREEN_SIZE.width, SCREEN_SIZE.height);
    }
    /** Écrit une zone qui change, seulement quand elle change. */
    const put = (row: number, column: number, width: number, text: string, style: Style = {}) => {
      const key = `${text}|${style.ink}|${style.paper}`;
      if (drawn.get(`${row}:${column}`) === key) return;
      drawn.set(`${row}:${column}`, key);
      [...text.padEnd(width).slice(0, width)].forEach((letter, place) => drawMark(pen, { row, column: column + place, letter: letter === ' ' ? undefined : letter, ...style }));
    };

    // Mamie décroche : la ligne se remplit de n'importe quoi, puis la page revient.
    const isCalling = state.calledAt > 0 && now - state.calledAt < CALL_SECONDS;
    if (state.calledAt === 0 && now - state.since > PATIENCE && systemDate().getHours() >= EVENING && view.name !== 'end' && view.name !== 'dial') {
      state.calledAt = now;
      say(t('minitel.hello'));
      burst('bandpass', 1500, 0.35, 1.6);
      tried('skins-mamie');
    }
    if (isCalling) {
      for (let one = 0; one < 9; one += 1) drawMark(pen, { row: 1 + Math.floor(Math.random() * 20), column: Math.floor(Math.random() * COLUMNS), letter: String.fromCharCode(33 + Math.floor(Math.random() * 90)), ink: 2 + Math.floor(Math.random() * 6) });
    } else if (state.calledAt > 0 && now - state.calledAt < CALL_SECONDS + 0.2 && state.sent === page.marks.length) state.page = null;

    const sent = Math.min(page.marks.length, state.sent + elapsed * LINE_SPEED);
    for (let next = Math.floor(state.sent); next < Math.floor(sent); next += 1) drawMark(pen, page.marks[next]);
    state.sent = sent;
    const isLit = now % 1 < 0.62;
    if (view.name === 'end') page.marks.slice(0, Math.floor(sent)).forEach((mark) => mark.blinks && drawMark(pen, mark, isLit));

    // La rangée du haut : le service, le prix, et le « C » de « connecté ».
    const isConnected = view.name !== 'end' && view.name !== 'dial';
    const price = `${(((now - state.since) / 60) * PRICE).toFixed(2).replace('.', comma)} EUR`;
    put(0, 1, 24, isConnected ? '3615 ZICAMP' : '', { ink: 4 });
    put(0, 25, 10, isConnected ? price.padStart(10) : '', { ink: 6 });
    put(0, 37, 1, isConnected ? 'C' : 'F', { ink: 0, paper: 6 });
    if (sent < page.marks.length || !isConnected || isCalling) return;

    // Ce que l'on tape, et ce que le service répond.
    const field = ask.length + 2;
    const room = COLUMNS - field - 1;
    put(INPUT_ROW, field, room, input.padEnd(room, '.'), { ink: 7 });
    if (input.length < room) put(INPUT_ROW, field + input.length, 1, isLit ? ' ' : '.', { ink: 7, paper: isLit ? 6 : 0 });
    drawn.delete(`${INPUT_ROW}:${field + input.length - 1}`);
    const age = now - answer.at;
    const notice = said();
    const spoken = answer.text && age < 5 ? (age > 1.6 || age % 0.5 < 0.32 ? answer.text : '') : (notice ?? '');
    put(ANSWER_ROW, 1, 38, spoken, { ink: 7 });

    if (view.name !== 'track') return;
    const at = shownPosition(held);
    const { status: current } = useZicamp.getState();
    const isPaused = current === 'paused';
    put(6, 1, 12, isPaused ? (isLit ? t('minitel.paused') : '') : current === 'playing' ? t('minitel.playing') : '', { ink: 5 });
    put(BAND.row, 1, 5, clock(at), { ink: 7 });
    put(BAND.row, 35, 5, clock(duration()), { ink: 4 });
    const done = duration() > 0 ? Math.round((at / duration()) * BAND.cells * 2) : 0;
    const tile = (place: number) => (place < done ? 7 : 1);
    for (let cell = 0; cell < BAND.cells; cell += 1) drawMark(pen, { row: BAND.row, column: BAND.column + cell, tiles: [null, null, tile(cell * 2), tile(cell * 2 + 1), null, null] });
    levels(SPECTRUM.count).forEach((level, bar) => {
      const height = Math.round(level * SPECTRUM.rows * 3);
      for (let row = 0; row < SPECTRUM.rows; row += 1) {
        const shade = (from: number) => ((SPECTRUM.rows - row) * 3 - from <= height ? Math.min(7, 2 + Math.floor((SPECTRUM.rows - row) * 0.62)) : null);
        // Un pavé par case, le voisin reste noir : ce sont les barres d'époque.
        drawMark(pen, { row: SPECTRUM.row + row, column: SPECTRUM.column + bar, tiles: [shade(0), null, shade(1), null, shade(2), null] });
      }
    });
  });

  const refuse = (key: string) => {
    beep();
    say(t(`minitel.${key}`));
  };
  const sheets = Math.ceil(count / PER_SHEET);

  /** ENVOI : un numéro, un mot, ou rien. */
  const send = () => {
    const word = input.trim().toUpperCase();
    setInput('');
    if (!word) {
      if (view.name === 'track') toggle();
      else refuse('empty');
      return;
    }
    const { tracks } = useZicamp.getState();
    const words = Object.entries(t('minitel.words', { returnObjects: true }) as unknown as Record<string, { word: string; answer: string }>);
    const known = words.find(([, entry]) => entry.word === word);
    const special = tracks.findIndex(({ path }) => path === (word === t('minitel.marmotWord') ? MARMOT : word === t('minitel.gratinWord') ? 'zicamp:gratin' : ''));
    const number = /^\d{1,3}$/.test(word) ? Number(word) - 1 : special;
    if (tracks[number]) {
      shown.current = number;
      setView({ name: 'track', index: number });
      play(number);
    } else if (known) {
      say(known[1].answer);
      if (known[0] === 'ulla') tried('skins-ulla');
    } else if (word === t('minitel.gratinWord')) refuse('noGratin');
    else refuse(/^\d+$/.test(word) ? 'noTrack' : 'unknown');
  };

  const functions: Record<FunctionKey, () => void> = {
    sommaire: () => setView({ name: 'home', sheet: 0 }),
    guide: () => setView({ name: 'guide' }),
    annulation: () => setInput(''),
    correction: () => setInput((old) => old.slice(0, -1)),
    repetition: () => {
      if (view.name === 'track') seek(0);
      setCopy(copy + 1);
    },
    suite: () => {
      if (view.name === 'track') step(1);
      else if (view.name === 'home' && view.sheet < sheets - 1) setView({ name: 'home', sheet: view.sheet + 1 });
      else refuse('lastSheet');
    },
    retour: () => {
      if (view.name === 'track') step(-1);
      else if (view.name === 'home' && view.sheet === 0) refuse('lastSheet');
      else setView({ name: 'home', sheet: view.name === 'home' ? view.sheet - 1 : 0 });
    },
    envoi: send,
    connexion: () => {
      if (view.name === 'dial') return;
      if (view.name === 'end') {
        setView({ name: 'dial' });
        return;
      }
      line.current.resumes = isRunning();
      pause();
      tone(420, 0.2, 0.09, 0, 180);
      setView({ name: 'end', minutes: (performance.now() / 1000 - line.current.since) / 60 });
      tried('skins-minitel');
    },
  };
  const isOff = view.name === 'end' || view.name === 'dial';
  const run = (id: FunctionKey) => {
    tick();
    if (!isOff || id === 'connexion') functions[id]();
  };
  const type = (letter: string) => {
    tick();
    if (!isOff) setInput((old) => (old + letter).slice(0, COLUMNS - ask.length - 4));
  };

  // Le clavier de l'ordinateur fait celui du Minitel.
  const latest = useRef({ run, type });
  latest.current = { run, type };
  useEffect(() => {
    if (isBusy) return;
    const press = (event: KeyboardEvent) => {
      const active = useWindowsStore.getState().windows.find((window) => window.isActive)?.id;
      const target = event.target as Element;
      if (active !== windowId || event.ctrlKey || event.altKey || event.metaKey || (event.key === 'Enter' && target.closest('button'))) return;
      const letter = event.code.startsWith('Digit') ? event.code.slice(-1) : event.key.toUpperCase();
      if (SHORTCUTS[event.key]) latest.current.run(SHORTCUTS[event.key]);
      else if (/^[\p{L}\d'\-?.*#]$/u.test(letter)) latest.current.type(letter);
      else return;
      event.preventDefault();
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, [windowId, isBusy]);

  // Un clic sur une touche ne prend pas le clavier : « Entrée » reste ENVOI.
  const keepFocus = (event: React.MouseEvent) => event.preventDefault();
  const small = (letter: string) => <button key={letter} type="button" tabIndex={-1} onMouseDown={keepFocus} onClick={() => type(letter)}>{letter}</button>;
  const functionKey = (id: FunctionKey, label: React.ReactNode) => (
    <button key={id} type="button" data-key={id} title={t(`minitel.keys.${id}`)} aria-label={t(`minitel.keys.${id}`)} onMouseDown={keepFocus} onClick={() => run(id)}>
      {label}
    </button>
  );

  return (
    <div className={styles.minitel} onContextMenu={onMenu}>
      <svg className={styles.case} viewBox="0 0 408 350" data-drag-window="" aria-hidden="true">
        <path className={styles.lid} d="M30 15H376L399 36H7Z" />
        <rect className={styles.front} x="6" y="33" width="394" height="315" rx="9" />
        <path className={styles.ribs} d="M14 330H22M14 324H22M14 318H22M14 312H22M14 306H22M14 300H22" />
        <Doily />
      </svg>
      <div className={styles.tube}>
        <canvas ref={canvasRef} width={SCREEN_SIZE.width} height={ROWS * 10} aria-hidden="true" />
        {view.name === 'track' && <PositionSlider held={held} className={styles.band} />}
      </div>
      <span className={styles.spoken} role="status">{answer.text}</span>
      <Note text={t('minitel.note')} />
      <div className={styles.side}>
        <button type="button" aria-label={t('minimize')} title={t('minimize')} onClick={onMinimize}>_</button>
        <button type="button" aria-label={t('close')} title={t('close')} onClick={onClose}>×</button>
        <button type="button" className={styles.push} aria-pressed={showsList} title={t('list')} onClick={() => onToggleSide('list')}>{t('short.list')}</button>
        <button type="button" className={styles.push} aria-pressed={showsEqualizer} title={t('equalizer')} onClick={() => onToggleSide('equalizer')}>{t('short.equalizer')}</button>
        <button type="button" className={styles.push} aria-label={t('menu')} title={t('menu')} onClick={onMenu}>▼</button>
        <VolumeSlider className={styles.sound} />
        <i data-lit={!isOff || undefined} />
      </div>
      <div className={styles.keyboard} data-drag-window="">
        <div className={styles.letters}>
          {LETTERS.flatMap((row) => [...row]).map(small)}
          {functionKey('connexion', <>CONNEXION<br />FIN</>)}
          <button type="button" tabIndex={-1} aria-label={t('minitel.keys.space')} className={styles.space} onMouseDown={keepFocus} onClick={() => type(' ')} />
        </div>
        <div className={styles.digits}>{DIGITS.flatMap((row) => [...row]).map(small)}</div>
        <div className={styles.functions}>{FUNCTIONS.map(([id, label]) => functionKey(id, label))}</div>
      </div>
    </div>
  );
};
