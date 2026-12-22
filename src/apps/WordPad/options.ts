/** Options de WordPad, et unités de mesure de ses boîtes de dialogue. */
import { extensionOf } from '@/common/fs';
import { createSettingsStore } from '@/common/stores/settingsStore';

/** Longueur de chaque unité, en points. */
export const UNITS = { inches: 72, centimeters: 72 / 2.54, points: 1, picas: 12 } as const;
export type Unit = keyof typeof UNITS;

const SYMBOLS: Record<Unit, string> = { inches: '"', centimeters: ' cm', points: ' pt', picas: ' pi' };
/** Écritures admises, quelle que soit l'unité choisie. */
const SUFFIXES: Record<string, Unit> = { '"': 'inches', in: 'inches', po: 'inches', pouce: 'inches', pouces: 'inches', cm: 'centimeters', pt: 'points', pi: 'picas' };

export const formatMeasure = (points: number, unit: Unit, language: string): string =>
  `${(points / UNITS[unit]).toLocaleString(language, { maximumFractionDigits: 2, useGrouping: false })}${SYMBOLS[unit]}`;

/** Longueur en points ; `null` si ce n'est pas une mesure. */
export const parseMeasure = (text: string, unit: Unit): number | null => {
  const match = /^(-?\d*(?:[.,]\d+)?)\s*(["a-z]*)$/i.exec(text.trim());
  if (!match || !/\d/.test(match[1])) return null;
  const suffix = match[2].toLowerCase();
  const known = suffix === '' ? unit : SUFFIXES[suffix];
  return known ? Math.round(Number(match[1].replace(',', '.')) * UNITS[known] * 100) / 100 : null;
};

export const DOCUMENT_KINDS = ['text', 'rtf', 'word', 'write', 'embedded'] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export type Bar = 'toolbar' | 'formatBar' | 'ruler' | 'statusBar';

export interface KindOptions extends Record<Bar, boolean> {
  /** Retour automatique à la ligne : aucun, au bord de la fenêtre ou à la marge de droite. */
  wrap: 'none' | 'window' | 'ruler';
}

export interface WordPadOptions {
  unit: Unit;
  selectsWords: boolean;
  kinds: Record<DocumentKind, KindOptions>;
}

const ALL_BARS = { toolbar: true, formatBar: true, ruler: true, statusBar: true };

/** Un document texte n'a ni barre de format ni règle : il ne garde pas de mise en forme. */
export const useWordPadOptions = createSettingsStore<WordPadOptions>('mid-2000-pc-wordpad-v1', {
  unit: typeof navigator !== 'undefined' && navigator.language.startsWith('en-US') ? 'inches' : 'centimeters',
  selectsWords: true,
  kinds: {
    text: { ...ALL_BARS, formatBar: false, ruler: false, wrap: 'window' },
    rtf: { ...ALL_BARS, wrap: 'window' },
    word: { ...ALL_BARS, wrap: 'window' },
    write: { ...ALL_BARS, wrap: 'window' },
    embedded: { ...ALL_BARS, wrap: 'window' },
  },
});

const KINDS_BY_EXTENSION: Record<string, DocumentKind> = { txt: 'text', doc: 'word', wri: 'write' };

export const kindOf = (name: string): DocumentKind => KINDS_BY_EXTENSION[extensionOf(name)] ?? 'rtf';
