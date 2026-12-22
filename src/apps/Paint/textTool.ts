import { Bitmap, createBitmap, getPixel, parseColor, setPixel } from './bitmap';

export interface TextFont {
  family: string;
  /** Taille en points. */
  size: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export const DEFAULT_TEXT_FONT: TextFont = { family: 'Arial', size: 12, bold: false, italic: false, underline: false };

export const pixelSize = (font: TextFont): number => Math.round((font.size * 96) / 72);
export const lineHeight = (font: TextFont): number => Math.round(pixelSize(font) * 1.25);

/** Texte de l'outil Texte, en points sans lissage. `background` nul : fond transparent. */
export const rasterizeText = (
  text: string,
  width: number,
  height: number,
  color: string,
  background: string | null,
  font: TextFont
): Bitmap => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const fontSize = pixelSize(font);
  const rowHeight = lineHeight(font);
  context.font = `${font.italic ? 'italic ' : ''}${font.bold ? 'bold ' : ''}${fontSize}px '${font.family}', sans-serif`;
  context.textBaseline = 'middle';

  let row = 0;
  const write = (line: string) => {
    const middle = row * rowHeight + rowHeight / 2 + 1;
    context.fillText(line, 2, middle);
    if (font.underline) context.fillRect(2, Math.round(middle + fontSize * 0.45), Math.round(context.measureText(line.trimEnd()).width), Math.max(1, Math.round(fontSize / 16)));
    row += 1;
  };
  for (const paragraph of text.split('\n')) {
    // Coupe aux mots, comme la zone de saisie.
    let line = '';
    for (const word of paragraph.split(/(?<=\s)/)) {
      if (line !== '' && context.measureText(line + word.trimEnd()).width > width - 4) {
        write(line);
        line = '';
      }
      line += word;
    }
    write(line);
  }

  const ink = context.getImageData(0, 0, width, height);
  const result = background ? createBitmap(width, height, parseColor(background)) : createBitmap(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) if (getPixel(ink, x, y)[3] > 110) setPixel(result, x, y, parseColor(color));
  }
  return result;
};
