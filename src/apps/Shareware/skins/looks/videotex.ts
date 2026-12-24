/** L'écran d'un Minitel : 40 lettres sur 25 rangées, huit gris, et des mosaïques de six pavés par case. */
import { eachDot } from '../dots';

export const COLUMNS = 40;
export const ROWS = 25;
const [WIDTH, HEIGHT] = [8, 10];
export const SCREEN_SIZE = { width: COLUMNS * WIDTH, height: ROWS * HEIGHT };

/** Ce que donnaient les huit couleurs sur un écran qui n'en avait pas. */
const GREYS = ['#0b0c0e', '#4a4d52', '#66696e', '#85888c', '#a0a3a6', '#bfc1c2', '#dcdddb', '#fbfaf4'];
export const greyOf = (level: number): string => GREYS[level];

export interface Style {
  /** Gris de la lettre et du fond, de 0 (noir) à 7 (blanc). */
  ink?: number;
  paper?: number;
  /** Double largeur, double hauteur. */
  isWide?: boolean;
  isTall?: boolean;
  blinks?: boolean;
}

/** Ce que la ligne envoie d'un coup : une lettre, ou une case de mosaïque. */
interface Mark extends Style {
  row: number;
  column: number;
  letter?: string;
  /** Gris de chacun des six pavés, deux par deux ; `null` : le fond. */
  tiles?: (number | null)[];
}

/** Hauteur des trois rangs de pavés d'une case. */
const TILE_ROWS = [
  [0, 3],
  [3, 4],
  [7, 3],
];

export const drawMark = (pen: CanvasRenderingContext2D, mark: Mark, isLit = true): void => {
  const { row, column, letter, tiles, ink = 7, paper = 0, isWide, isTall } = mark;
  const [across, down] = [isWide ? 2 : 1, isTall ? 2 : 1];
  const [x, y] = [column * WIDTH, row * HEIGHT];
  pen.fillStyle = GREYS[paper];
  pen.fillRect(x, y, WIDTH * across, HEIGHT * down);
  if (!isLit) return;
  pen.fillStyle = GREYS[ink];
  if (letter) eachDot(letter, (dx, dy) => pen.fillRect(x + (dx + 1) * across, y + (dy + 1) * down, across, down));
  tiles?.forEach((level, index) => {
    if (level === null) return;
    const [top, height] = TILE_ROWS[Math.floor(index / 2)];
    pen.fillStyle = GREYS[level];
    pen.fillRect(x + (index % 2) * 4, y + top, 4, height);
  });
};

/** Une page du service, dans l'ordre où la ligne la dépose à l'écran. */
export class Page {
  readonly marks: Mark[] = [];

  write(row: number, column: number, text: string, style: Style = {}): this {
    [...text].forEach((letter, index) => {
      if (letter === ' ' && !style.paper) return;
      this.marks.push({ row, column: column + index * (style.isWide ? 2 : 1), letter: letter === ' ' ? undefined : letter, ...style });
    });
    return this;
  }

  center(row: number, text: string, style: Style = {}): this {
    return this.write(row, Math.max(0, Math.round((COLUMNS - text.length * (style.isWide ? 2 : 1)) / 2)), text, style);
  }

  /** Un dessin en pavés : un chiffre de 0 à 7 par pavé, ou un point pour le vide. */
  picture(row: number, column: number, lines: string[]): this {
    const width = Math.ceil(Math.max(...lines.map((line) => line.length)) / 2);
    for (let top = 0; top < lines.length; top += 3) {
      for (let left = 0; left < width; left += 1) {
        const tiles = [0, 1, 2, 3, 4, 5].map((index) => {
          const key = lines[top + Math.floor(index / 2)]?.[left * 2 + (index % 2)] ?? '.';
          return key === '.' ? null : Number(key);
        });
        if (tiles.some((tile) => tile !== null)) this.marks.push({ row: row + top / 3, column: column + left, tiles });
      }
    }
    return this;
  }
}

/** Un texte agrandi en pavés, pour les gros titres. */
export const enlarge = (text: string, ink: number, scale = 2): string[] => {
  const lines: string[][] = [];
  eachDot(text, (x, y) => {
    for (let down = 0; down < scale; down += 1) for (let across = 0; across < scale; across += 1) (lines[y * scale + down] ??= [])[x * scale + across] = String(ink);
  });
  const width = Math.max(...lines.filter(Boolean).map((line) => line.length));
  return Array.from({ length: lines.length }, (_, row) => Array.from({ length: width }, (__, column) => lines[row]?.[column] ?? '.').join(''));
};
