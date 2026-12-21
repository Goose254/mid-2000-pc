import { readStored, writeStored } from '@/common/utils/storage'

type Parameters = {
      rows: number;
      cols: number;
      mines: number;
}

export type StandardDifficulty = 'beginner' | 'intermediate' | 'expert'

export type Difficulty = StandardDifficulty | 'custom'

export type MinesweeperOptions = {
      difficulty: Difficulty;
      customParams: Parameters;
      marksEnabled: boolean;
      colorEnabled: boolean;
      soundEnabled: boolean;
}

export const difficultiesParams: Record<StandardDifficulty, Parameters> = {
      beginner: { rows: 9, cols: 9, mines: 10 },
      intermediate: { rows: 16, cols: 16, mines: 40 },
      expert: { rows: 16, cols: 30, mines: 99 },
}

/* The bounds of the custom game dialog, matching the original: out of range values are clamped, never rejected */
const customBounds = {
      rows: { min: 9, max: 24 },
      cols: { min: 9, max: 30 },
      mines: { min: 10, max: 668 },
}

export const clampCustomParams = ({ rows, cols, mines }: Parameters): Parameters => {
      const height = Math.max(customBounds.rows.min, Math.min(rows, customBounds.rows.max))
      const width = Math.max(customBounds.cols.min, Math.min(cols, customBounds.cols.max))

      return {
            rows: height,
            cols: width,
            mines: Math.max(customBounds.mines.min, Math.min(mines, customBounds.mines.max, (height - 1) * (width - 1))),
      }
}

export const paramsOf = ({ difficulty, customParams }: Pick<MinesweeperOptions, 'difficulty' | 'customParams'>): Parameters =>
      difficulty === 'custom' ? customParams : difficultiesParams[difficulty]

/* The original kept its options in the registry: the last difficulty comes back at the next launch */
const STORAGE_KEY = 'minesweeper-options-v1'

const defaultOptions: MinesweeperOptions = {
      difficulty: 'beginner',
      customParams: difficultiesParams.beginner,
      marksEnabled: true,
      colorEnabled: true,
      soundEnabled: false,
}

/* Only the well formed fields of the stored options are kept */
export const parseOptions = (stored: unknown): MinesweeperOptions => {
      const source = (typeof stored === 'object' && stored !== null ? stored : {}) as Partial<Record<keyof MinesweeperOptions, unknown>>
      const custom = source.customParams as Partial<Parameters> | undefined
      const isCustomValid = [custom?.rows, custom?.cols, custom?.mines].every(Number.isInteger)
      const difficulties: Difficulty[] = ['beginner', 'intermediate', 'expert', 'custom']
      const flag = (key: 'marksEnabled' | 'colorEnabled' | 'soundEnabled') => {
            const value = source[key]
            return typeof value === 'boolean' ? value : defaultOptions[key]
      }

      return {
            difficulty: difficulties.find((difficulty) => difficulty === source.difficulty) ?? defaultOptions.difficulty,
            customParams: isCustomValid ? clampCustomParams(custom as Parameters) : defaultOptions.customParams,
            marksEnabled: flag('marksEnabled'),
            colorEnabled: flag('colorEnabled'),
            soundEnabled: flag('soundEnabled'),
      }
}

export const loadOptions = (): MinesweeperOptions => parseOptions(readStored(STORAGE_KEY))

export const saveOptions = (options: MinesweeperOptions): void => writeStored(STORAGE_KEY, options)
