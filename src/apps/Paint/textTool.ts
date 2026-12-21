import { Bitmap, createBitmap, getPixel, parseColor, setPixel } from './bitmap';

const FONT_SIZE = 16;
const LINE_HEIGHT = 20;

/** Texte de l'outil Texte, en points sans lissage. `background` nul : fond transparent. */
export const rasterizeText = (
  text: string,
  width: number,
  height: number,
  color: string,
  background: string | null
): Bitmap => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.font = `${FONT_SIZE}px Arial, sans-serif`;
  context.textBaseline = 'middle';

  let row = 0;
  const write = (line: string) => {
    context.fillText(line, 2, row * LINE_HEIGHT + LINE_HEIGHT / 2 + 1);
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
