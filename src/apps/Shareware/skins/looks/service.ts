/** Les pages de 3615 ZICAMP, le service de Maxime. */
import type { Track } from '@/apps/MediaPlayer/tracks';
import { MARMOT_SIZE, marmotKey } from '../marmotSprite';
import { clock } from '../text';
import { COLUMNS, enlarge, Page } from './videotex';

export type View = { name: 'home'; sheet: number } | { name: 'track'; index: number } | { name: 'guide' } | { name: 'dial' } | { name: 'end'; minutes: number };

/** Titres par page. */
export const PER_SHEET = 8;
/** Le vrai prix d'une minute de 3615, en 2005. */
export const PRICE = 0.34;

type Translate = (key: string, values?: Record<string, unknown>) => string;

const SHADES: Record<string, string> = { k: '1', B: '4', b: '3', c: '6', w: '7', e: '0' };
const marmot = (): string[] => Array.from({ length: MARMOT_SIZE }, (_, y) => Array.from({ length: MARMOT_SIZE }, (__, x) => SHADES[marmotKey(x, y)] ?? '.').join(''));

/** Une frise de pavés, comme en bas de tous les services. */
const frieze = (page: Page, row: number): Page => page.picture(row, 0, ['66.55.44.33.22.11.'.repeat(5).slice(0, 80), '.66.55.44.33.22.11'.repeat(5).slice(0, 80), '..66.55.44.33.22.1'.repeat(5).slice(0, 80)]);

/** Rangée où l'on tape, et celle où le service répond. */
export const INPUT_ROW = 21;
export const ANSWER_ROW = 22;
const ask = (page: Page, t: Translate): Page => page.write(INPUT_ROW, 1, t('minitel.ask'), { ink: 5 });

const cut = (text: string, room: number): string => (text.length > room ? `${text.slice(0, room - 3)}...` : text);

const home = (tracks: Track[], sheet: number, t: Translate): Page => {
  const page = new Page().picture(1, 2, enlarge('ZICAMP', 7)).write(6, 0, ` ${t('minitel.slogan')}`.padEnd(COLUMNS), { ink: 0, paper: 5 });
  tracks.slice(sheet * PER_SHEET, (sheet + 1) * PER_SHEET).forEach((track, row) => {
    const number = String(sheet * PER_SHEET + row + 1).padStart(2);
    const name = cut(track.title === 'Zicamp' ? track.artist : track.title, 21);
    page.write(8 + row, 2, number, { ink: 7 }).write(8 + row, 5, name, { ink: 6 });
    if (track.duration) page.write(8 + row, 5 + name.length + 1, '.'.repeat(Math.max(0, 22 - name.length)), { ink: 2 }).write(8 + row, 28, clock(track.duration), { ink: 5 });
  });
  page.picture(9, 32, marmot());
  const sheets = Math.ceil(tracks.length / PER_SHEET);
  if (sheets > 1) page.write(16, 5, t('minitel.sheet', { sheet: sheet + 1, sheets }), { ink: 4 });
  return ask(frieze(page, 18), t).write(23, 1, t('minitel.help'), { ink: 4 });
};

const track = (tracks: Track[], index: number, t: Translate): Page => {
  const { title, artist } = tracks[index] ?? { title: '', artist: '' };
  const page = new Page();
  if (title.length <= 19) page.center(2, title, { isWide: true, isTall: true });
  else page.center(2, cut(title, 38), { isTall: true });
  return ask(page.center(4, artist, { ink: 5 }), t).write(23, 1, t('minitel.trackHelp'), { ink: 4 });
};

const guide = (t: Translate): Page => {
  const page = new Page().write(1, 1, t('minitel.guide'), { isWide: true, isTall: true });
  t('minitel.guideText')
    .split('\n')
    .forEach((line, row) => {
      const [key, meaning] = line.split('|');
      if (meaning && key.trim()) page.write(4 + row, 1, ` ${key} `, { ink: 0, paper: 5 });
      page.write(4 + row, meaning ? 15 : 1, meaning ?? key, { ink: meaning ? 6 : 5 });
    });
  return ask(page, t);
};

const dial = (t: Translate): Page => new Page().write(3, 2, t('minitel.line'), { ink: 5 }).write(6, 2, '3615', { isWide: true, isTall: true }).write(9, 2, `code : ZICAMP`, { ink: 6 });

const end = (minutes: number, t: Translate): Page => {
  const seconds = Math.round(minutes * 60);
  const price = (minutes * PRICE).toFixed(2).replace('.', t('minitel.comma'));
  const page = new Page().center(3, t('minitel.over'), { isTall: true }).write(8, 4, t('minitel.time', { time: clock(seconds) }), { ink: 6 }).write(10, 4, t('minitel.cost', { price }), { ink: 6 });
  t('minitel.notebook')
    .split('\n')
    .forEach((line, row) => page.write(14 + row, 4, line, { ink: 5 }));
  return page.write(23, 1, t('minitel.callAgain'), { ink: 4, blinks: true });
};

export const pageOf = (view: View, tracks: Track[], t: Translate): Page => {
  if (view.name === 'home') return home(tracks, view.sheet, t);
  if (view.name === 'track') return track(tracks, view.index, t);
  if (view.name === 'guide') return guide(t);
  if (view.name === 'dial') return dial(t);
  return end(view.minutes, t);
};
