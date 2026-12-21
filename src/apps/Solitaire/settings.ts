import { readStored, writeStored } from '@/common/utils/storage';
import type { GameRules } from './game';

const STORAGE_KEY = 'mid-2000-pc-solitaire-v1';

export interface SolitaireSettings extends GameRules {
  showStatusBar: boolean;
  /** Ne déplace que le contour des cartes. */
  outlineDragging: boolean;
  /** À Las Vegas, le gain se cumule d'une partie à l'autre. */
  keepScore: boolean;
  back: number;
}

export const loadSettings = (): SolitaireSettings => ({
  drawCount: 3,
  scoring: 'standard',
  isTimed: true,
  showStatusBar: true,
  outlineDragging: false,
  keepScore: false,
  back: 0,
  ...(readStored(STORAGE_KEY) as Partial<SolitaireSettings> | null),
});

export const saveSettings = (settings: SolitaireSettings): void => writeStored(STORAGE_KEY, settings);
