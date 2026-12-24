/** La marmotte de Zicamp, en pixels : elle hoche la tête en musique et dort le reste du temps. */
const BODY = `
.....kkkkkk.....
..kkkBBBBBBkkk..
.kbBkBBBBBBkBbk.
.kbBBBBBBBBBBbk.
..kBBeBBBBeBBk..
..kBBBBkkBBBBk..
..kBccckkcccBk..
...kccwwwwcck...
...kkcwwwwckk...
..kBBkcccckBBk..
.kBBkBccccBkBBk.
.kbbkBccccBkbbk.
..kkBBccccBBkk..
...kBBccccBBk...
...kbBBccBBbk...
...kkkk..kkkk...`
  .trim()
  .split('\n');

const COLORS: Record<string, string> = { k: '#2a1a10', B: '#a8743c', b: '#7d5228', c: '#efd9ac', w: '#ffffff', e: '#1a1008' };
export const MARMOT_SIZE = 16;

/** Lettre de la couleur d'un point, ou un point pour le vide. */
export const marmotKey = (x: number, y: number): string => BODY[y][x];

export type Mood = 'awake' | 'asleep' | 'whistling';

export const drawMarmot = (pen: CanvasRenderingContext2D, x: number, y: number, mood: Mood, scale = 1): void => {
  BODY.forEach((line, row) =>
    [...line].forEach((key, column) => {
      let color = COLORS[key];
      if (!color) return;
      if (key === 'e' && mood === 'asleep') color = COLORS.b;
      if (key === 'w' && mood === 'whistling') color = row === 7 ? COLORS.k : '#8a2f2a';
      if (key === 'w' && mood === 'asleep') color = COLORS.c;
      pen.fillStyle = color;
      pen.fillRect(x + column * scale, y + row * scale, scale, scale);
    })
  );
};
