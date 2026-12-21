import type React from 'react';

/** Police du Bloc-notes, commune à tous ses documents comme sous Windows. */
export interface NotepadFont {
  family: string;
  /** Taille en points. */
  size: number;
  bold: boolean;
  italic: boolean;
}

export const DEFAULT_FONT: NotepadFont = { family: 'Lucida Console', size: 10, bold: false, italic: false };

export const FONT_FAMILIES = [
  'Arial',
  'Comic Sans MS',
  'Courier New',
  'Georgia',
  'Lucida Console',
  'Tahoma',
  'Times New Roman',
  'Verdana',
];

export const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];

const MONOSPACE = ['Courier New', 'Lucida Console'];

export const fontStyle = ({ family, size, bold, italic }: NotepadFont): React.CSSProperties => ({
  fontFamily: `'${family}', ${MONOSPACE.includes(family) ? 'monospace' : 'sans-serif'}`,
  fontSize: `${Math.round((size * 96) / 72)}px`,
  fontWeight: bold ? 'bold' : 'normal',
  fontStyle: italic ? 'italic' : 'normal',
  lineHeight: 1.2,
});
