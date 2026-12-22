/** Réglages, statistiques et partie enregistrée du Spider Solitaire. */
import { readStored, writeStored } from '@/common/utils/storage';
import type { SpiderGame, SuitCount } from './game';

const OPTIONS_KEY = 'mid-2000-pc-spider-options-v1';
const RECORDS_KEY = 'mid-2000-pc-spider-records-v1';
const SAVED_KEY = 'mid-2000-pc-spider-saved-v1';

export const DEFAULT_OPTIONS = {
  isAnimated: true,
  savesOnExit: false,
  opensLast: false,
  confirmsSave: true,
  confirmsOpen: true,
  hasSound: true,
};
export type SpiderOptions = typeof DEFAULT_OPTIONS;

export interface SpiderRecord {
  best: number;
  won: number;
  lost: number;
  /** Série en cours : positive pour des victoires, négative pour des défaites. */
  streak: number;
  bestWins: number;
  bestLosses: number;
}
export type SpiderRecords = Record<SuitCount, SpiderRecord>;

const NO_RECORD: SpiderRecord = { best: 0, won: 0, lost: 0, streak: 0, bestWins: 0, bestLosses: 0 };
export const NO_RECORDS: SpiderRecords = { 1: NO_RECORD, 2: NO_RECORD, 4: NO_RECORD };

/** Statistiques d'un niveau après une partie finie, ou abandonnée. */
export const recordGame = (record: SpiderRecord, hasWon: boolean, score: number): SpiderRecord => {
  const streak = hasWon ? Math.max(0, record.streak) + 1 : Math.min(0, record.streak) - 1;
  return {
    best: hasWon ? Math.max(record.best, score) : record.best,
    won: record.won + Number(hasWon),
    lost: record.lost + Number(!hasWon),
    streak,
    bestWins: Math.max(record.bestWins, streak),
    bestLosses: Math.max(record.bestLosses, -streak),
  };
};

export const loadOptions = (): SpiderOptions => ({ ...DEFAULT_OPTIONS, ...(readStored(OPTIONS_KEY) as Partial<SpiderOptions> | null) });
export const saveOptions = (options: SpiderOptions): void => writeStored(OPTIONS_KEY, options);
export const loadRecords = (): SpiderRecords => ({ ...NO_RECORDS, ...(readStored(RECORDS_KEY) as Partial<SpiderRecords> | null) });
export const saveRecords = (records: SpiderRecords): void => writeStored(RECORDS_KEY, records);

export interface SavedGame {
  game: SpiderGame;
  /** La même, telle que distribuée : « Recommencer cette partie ». */
  first: SpiderGame;
}
export const loadGame = (): SavedGame | null => {
  const saved = readStored(SAVED_KEY) as Partial<SavedGame> | null;
  return saved?.game?.columns?.length === 10 && saved.first?.columns?.length === 10 ? (saved as SavedGame) : null;
};
export const saveGame = (saved: SavedGame): void => writeStored(SAVED_KEY, saved);
