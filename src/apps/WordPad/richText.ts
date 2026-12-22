/** Document de WordPad, indépendant de la page qui l'affiche et du fichier qui le garde. */

export interface TextStyle {
  font: string;
  /** Taille en points. */
  size: number;
  /** `#rrggbb` */
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export interface TextRun extends TextStyle {
  text: string;
}

export type Alignment = 'left' | 'center' | 'right';

/** Retraits, en points ; `first` s'ajoute à gauche pour la première ligne, et peut être négatif. */
export interface Indent {
  left: number;
  right: number;
  first: number;
}

export const NO_INDENT: Indent = { left: 0, right: 0, first: 0 };

export interface Paragraph {
  align: Alignment;
  bullet: boolean;
  /** Absent sans retrait. */
  indent?: Indent;
  /** Taquets de tabulation, en points depuis la marge ; absent s'il n'y en a pas. */
  tabs?: number[];
  runs: TextRun[];
}

export const DEFAULT_STYLE: TextStyle = {
  font: 'Arial',
  size: 10,
  color: '#000000',
  bold: false,
  italic: false,
  underline: false,
};

export const plainParagraph = (text: string): Paragraph => ({
  align: 'left',
  bullet: false,
  runs: text === '' ? [] : [{ ...DEFAULT_STYLE, text }],
});

export const fromText = (text: string): Paragraph[] => text.split(/\r\n|\n|\r/).map(plainParagraph);

export const toText = (paragraphs: Paragraph[]): string =>
  paragraphs.map(({ runs }) => runs.map(({ text }) => text).join('')).join('\r\n');

const isSameStyle = (first: TextStyle, second: TextStyle): boolean =>
  (Object.keys(DEFAULT_STYLE) as (keyof TextStyle)[]).every((key) => first[key] === second[key]);

/** Ajoute du texte, à la suite du dernier morceau s'il a le même style. */
export const appendText = (paragraph: Paragraph, text: string, style: TextStyle): void => {
  if (text === '') return;
  const last = paragraph.runs[paragraph.runs.length - 1];
  if (last && isSameStyle(last, style)) last.text += text;
  else paragraph.runs.push({ ...style, text });
};

/** Retraits et taquets d'un paragraphe, sans ceux qui ne changent rien. */
export const layoutOf = (indent: Indent, tabs: number[]): Pick<Paragraph, 'indent' | 'tabs'> => ({
  ...((indent.left || indent.right || indent.first) && { indent }),
  ...(tabs.length > 0 && { tabs }),
});
