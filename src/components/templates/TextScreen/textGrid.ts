/** Écran de texte de la carte vidéo : 80 colonnes sur 25 lignes. Fonctions pures. */
export const COLUMNS = 80;
export const ROWS = 25;

/** Couleurs du texte et du fond, comme sur une carte VGA. */
export type TextStyle = 'grey' | 'white' | 'inverse' | 'setup' | 'setupWhite' | 'setupInverse' | 'bar' | 'setupYellow';

export interface TextRun {
  text: string;
  style: TextStyle;
  /** Touche que vaut un clic sur ce texte. */
  key?: string;
}

interface Cell {
  char: string;
  style: TextStyle;
  key?: string;
}

/** Coupe un texte aux espaces ; la suite d'un point « • » s'aligne sur lui. */
export const wrapText = (text: string, width: number): string[] =>
  text.split('\n').flatMap((paragraph) => {
    const indent = ' '.repeat(paragraph.match(/^\s*(•\s+)?/)?.[0].length ?? 0);
    const lines: string[] = [];
    let line = '';
    for (const word of paragraph.split(/(?<=\S)\s+(?=\S)/)) {
      const next = line === '' ? word : `${line} ${word}`;
      if (next.length <= width || line === '') line = next;
      else {
        lines.push(line);
        line = indent + word;
      }
    }
    return [...lines, line];
  });

/** Coupe au bord de l'écran, comme une console : au caractère près. */
export const breakLines = (text: string): string[] =>
  text.split('\n').flatMap((line) => line.match(new RegExp(`.{1,${COLUMNS}}`, 'g')) ?? ['']);

export class TextGrid {
  private readonly cells: Cell[][];

  constructor(private readonly base: TextStyle = 'grey') {
    this.cells = Array.from({ length: ROWS }, () => Array.from({ length: COLUMNS }, () => ({ char: ' ', style: base })));
  }

  put(x: number, y: number, text: string, style: TextStyle = this.base, key?: string): this {
    [...text].forEach((char, index) => {
      const row = this.cells[y];
      if (row && x + index >= 0 && x + index < COLUMNS) row[x + index] = { char, style, key };
    });
    return this;
  }

  /** Écrit un texte sur plusieurs lignes ; rend la première ligne libre dessous. */
  write(x: number, y: number, text: string, width = COLUMNS - x, style?: TextStyle): number {
    const lines = wrapText(text, width);
    lines.forEach((line, index) => this.put(x, y + index, line, style));
    return y + lines.length;
  }

  center(y: number, text: string, style?: TextStyle): this {
    return this.put(Math.floor((COLUMNS - text.length) / 2), y, text, style);
  }

  fill(x: number, y: number, width: number, height: number, style: TextStyle = this.base): this {
    for (let row = 0; row < height; row += 1) this.put(x, y + row, ' '.repeat(width), style);
    return this;
  }

  box(x: number, y: number, width: number, height: number, isDouble = false, style?: TextStyle): this {
    const [topLeft, topRight, bottomLeft, bottomRight, horizontal, vertical] = isDouble ? '╔╗╚╝═║' : '┌┐└┘─│';
    this.fill(x, y, width, height, style);
    this.put(x, y, topLeft + horizontal.repeat(width - 2) + topRight, style);
    for (let row = 1; row < height - 1; row += 1) this.put(x, y + row, vertical, style).put(x + width - 1, y + row, vertical, style);
    return this.put(x, y + height - 1, bottomLeft + horizontal.repeat(width - 2) + bottomRight, style);
  }

  rows(): TextRun[][] {
    return this.cells.map((row) => {
      const runs: TextRun[] = [];
      row.forEach(({ char, style, key }) => {
        const last = runs[runs.length - 1];
        if (last && last.style === style && last.key === key) last.text += char;
        else runs.push({ text: char, style, key });
      });
      return runs;
    });
  }
}
