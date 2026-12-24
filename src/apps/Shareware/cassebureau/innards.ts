/** Ce qu'il y a derrière l'écran : l'intérieur d'un PC, et ce que des clients y ont laissé. */
import i18n from 'i18next';

const images = import.meta.glob<string>('./finds/*.svg', { eager: true, query: '?url', import: 'default' });

/** Trouvées en réparation par Sandrine Kowalczyk ; leur histoire est dans `texts`. */
export const FINDS = ['coin', 'ham', 'sock', 'note', 'mouse', 'floppy', 'card', 'egg', 'dust'] as const;
export type FindId = (typeof FINDS)[number];

export interface Find {
  id: FindId;
  /** Son milieu. */
  x: number;
  y: number;
}

export const FIND_SIZE = 96;

type Context = CanvasRenderingContext2D;
type Dice = (from: number, to: number) => number;

/** Toujours le même désordre pour une même graine. */
const diceOf = (seed: number): Dice => (from, to) => {
  seed = (seed * 16807) % 2147483647;
  return from + ((seed - 1) / 2147483646) * (to - from);
};

const box = (context: Context, x: number, y: number, width: number, height: number, fill: string | CanvasGradient, stroke = '', radius = 0): void => {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
  if (!stroke) return;
  context.strokeStyle = stroke;
  context.lineWidth = 1;
  context.stroke();
};
const disc = (context: Context, x: number, y: number, radius: number, fill: string | CanvasGradient, stroke = '', width = 1): void => {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
  if (!stroke) return;
  context.strokeStyle = stroke;
  context.lineWidth = width;
  context.stroke();
};
const metal = (context: Context, x: number, y: number, width: number, height: number, from: string, to: string): CanvasGradient => {
  const gradient = context.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  return gradient;
};

const drawTraces = (context: Context, dice: Dice, width: number, height: number): void => {
  context.lineWidth = 1.6;
  for (let bundle = 0; bundle < 26; bundle += 1) {
    const [x, y] = [dice(20, width - 160), dice(20, height - 120)];
    const [across, down, bend] = [dice(60, 260), dice(40, 200) * (dice(0, 1) < 0.5 ? -1 : 1), dice(20, 60)];
    context.strokeStyle = dice(0, 1) < 0.3 ? '#2f9a5c' : '#1e7443';
    for (let line = 0; line < Math.floor(dice(3, 9)); line += 1) {
      const gap = line * 5;
      context.beginPath();
      context.moveTo(x, y + gap);
      context.lineTo(x + across - gap, y + gap);
      context.lineTo(x + across + bend - gap, y + gap + Math.sign(down) * bend);
      context.lineTo(x + across + bend - gap, y + gap + down);
      context.stroke();
      disc(context, x, y + gap, 2.2, '#c8a64a');
      disc(context, x + across + bend - gap, y + gap + down, 2.2, '#c8a64a');
    }
  }
};

const drawChip = (context: Context, x: number, y: number, width: number, height: number, label: string): void => {
  context.fillStyle = '#c3c8cf';
  for (let pin = x + 5; pin < x + width - 4; pin += 6) {
    context.fillRect(pin, y - 4, 3, 4);
    context.fillRect(pin, y + height, 3, 4);
  }
  for (let pin = y + 5; pin < y + height - 4; pin += 6) {
    context.fillRect(x - 4, pin, 4, 3);
    context.fillRect(x + width, pin, 4, 3);
  }
  box(context, x, y, width, height, metal(context, x, y, width, height, '#2b2e33', '#111316'), '#000', 2);
  disc(context, x + 8, y + 8, 2.4, '#3d4147');
  context.fillStyle = '#b4b9bf';
  context.font = '8px "Courier New", monospace';
  label.split('\n').forEach((line, index) => context.fillText(line, x + 9, y + height / 2 + index * 10 - 2));
};

const drawCapacitor = (context: Context, x: number, y: number, radius: number): void => {
  disc(context, x + 3, y + 4, radius, 'rgba(0,0,0,.45)');
  disc(context, x, y, radius, '#1c2f66', '#0b1431');
  disc(context, x, y, radius - 2.5, metal(context, x - radius, y - radius, radius * 2, radius * 2, '#e8ecf1', '#8a929d'));
  context.strokeStyle = '#6c747f';
  context.beginPath();
  context.moveTo(x - radius + 4, y);
  context.lineTo(x + radius - 4, y);
  context.moveTo(x, y - radius + 4);
  context.lineTo(x, y + radius - 4);
  context.stroke();
};

const drawFan = (context: Context, x: number, y: number, radius: number, color: string): void => {
  disc(context, x, y, radius, '#08090a', '#3b4047', 5);
  for (let blade = 0; blade < 7; blade += 1) {
    context.save();
    context.translate(x, y);
    context.rotate((blade * Math.PI * 2) / 7);
    context.beginPath();
    context.moveTo(0, -radius * 0.2);
    context.bezierCurveTo(radius * 0.5, -radius * 0.35, radius * 0.75, -radius * 0.6, radius * 0.5, -radius * 0.78);
    context.bezierCurveTo(radius * 0.2, -radius * 0.9, -radius * 0.05, -radius * 0.5, 0, -radius * 0.2);
    context.fillStyle = color;
    context.fill();
    context.restore();
  }
  disc(context, x, y, radius * 0.3, metal(context, x - radius * 0.3, y - radius * 0.3, radius * 0.6, radius * 0.6, '#d8dce2', '#8b929c'), '#30343a');
};

/** Fils qui pendent d'un point à un autre. */
const drawWires = (context: Context, dice: Dice, from: [number, number], to: [number, number], colors: string[], width = 4): void => {
  const sag = dice(60, 180);
  colors.forEach((color, index) => {
    const [dx, dy] = [index * width * 0.9 + dice(-4, 4), index * width * 0.5 + dice(-6, 6)];
    context.beginPath();
    context.moveTo(from[0] + dx, from[1] + dy);
    context.bezierCurveTo(from[0] + dx + 30, from[1] + sag + dy, to[0] - 60 + dx, to[1] + sag * 0.7 + dy, to[0] + dx, to[1] + dy);
    context.strokeStyle = 'rgba(0,0,0,.5)';
    context.lineWidth = width + 2;
    context.stroke();
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  });
};

const drawMachine = (context: Context, width: number, height: number): void => {
  const dice = diceOf(2005);
  context.fillStyle = metal(context, 0, 0, width, height, '#23272c', '#0c0d0f');
  context.fillRect(0, 0, width, height);
  // Tôle percée, du côté où l'air sort.
  for (let row = 0; row < height / 14; row += 1)
    for (let hole = 0; hole < 9; hole += 1) disc(context, width - 14 - hole * 13 - (row % 2) * 6.5, 12 + row * 14, 4, '#050506');

  const [boardWidth, boardHeight] = [width * 0.74, height * 0.92];
  context.save();
  context.translate(width * 0.03, height * 0.04);
  box(context, 0, 0, boardWidth, boardHeight, metal(context, 0, 0, boardWidth, boardHeight, '#14613a', '#0b3a22'), '#062012', 6);
  context.save();
  context.clip();
  drawTraces(context, dice, boardWidth, boardHeight);
  context.restore();
  for (const [x, y] of [[14, 14], [boardWidth - 14, 14], [14, boardHeight - 14], [boardWidth - 14, boardHeight - 14], [boardWidth * 0.5, 14]]) disc(context, x, y, 7, '#0a0b0c', '#c8a64a', 3);

  // Mémoire : trois barrettes, dont une d'une autre marque.
  for (let slot = 0; slot < 3; slot += 1) {
    const x = boardWidth * 0.62 + slot * 34;
    const stick = Math.min(330, boardHeight * 0.5);
    box(context, x, 34, 22, stick + 22, '#101114', '#000', 3);
    box(context, x + 6, 45, 11, stick, slot === 2 ? '#7a1f24' : '#1d7a45', '#0a2f1a');
    for (let chip = 0; chip < 8; chip += 1) box(context, x + 7.5, 54 + chip * (stick / 8), 8, strideOf(stick), '#15171a');
    box(context, x + 2, 26, 18, 9, '#e9e5da', '#8b8778', 2);
    box(context, x + 2, stick + 55, 18, 9, '#e9e5da', '#8b8778', 2);
  }
  // Cartes d'extension.
  for (let slot = 0; slot < 4; slot += 1) {
    box(context, 26, boardHeight * 0.62 + slot * 44, boardWidth * 0.34, 15, slot === 0 ? '#6b3f1d' : '#ece7d8', '#6e6957', 2);
    box(context, 32, boardHeight * 0.62 + slot * 44 + 6, boardWidth * 0.34 - 12, 3, '#22242a');
  }
  // Processeur, son radiateur et son ventilateur.
  const [cx, cy, side] = [boardWidth * 0.34, boardHeight * 0.3, Math.min(210, boardHeight * 0.36)];
  box(context, cx - side / 2, cy - side / 2, side, side, '#4a5058', '#15171a', 4);
  for (let fin = 0; fin < side; fin += 7) box(context, cx - side / 2 + fin, cy - side / 2, 3.5, side, '#a7aeb8');
  drawFan(context, cx, cy, side * 0.44, '#2a2d33');
  drawChip(context, boardWidth * 0.46, boardHeight * 0.62, 78, 78, 'KEVTEK\nKT-2005\n0417');
  drawChip(context, boardWidth * 0.68, boardHeight * 0.76, 104, 58, 'SON\nAC97-38');
  drawChip(context, boardWidth * 0.06, boardHeight * 0.09, 64, 44, 'BIOS\nXP');
  drawChip(context, boardWidth * 0.84, boardHeight * 0.58, 58, 58, 'LAN\n10/100');
  for (let index = 0; index < 9; index += 1) drawCapacitor(context, cx - side * 0.62 + index * 27, cy + side * 0.72 + (index % 3) * 5, 10);
  for (let index = 0; index < 5; index += 1) drawCapacitor(context, boardWidth * 0.52, 60 + index * 30, 9);
  // La pile qui garde l'heure.
  disc(context, boardWidth * 0.55, boardHeight * 0.88, 23, metal(context, boardWidth * 0.55 - 23, boardHeight * 0.88 - 23, 46, 46, '#f4f6f8', '#8d949e'), '#4a5058', 2);
  context.fillStyle = '#5f6771';
  context.font = '9px Arial, sans-serif';
  context.fillText('+ 3 V', boardWidth * 0.55 - 11, boardHeight * 0.88 + 3);
  context.restore();

  // À droite, l'alimentation et le disque dur.
  const right = width * 0.79;
  const side1 = width * 0.19;
  // Nappe grise à fil rouge, puis les fils de l'alimentation.
  const ribbon = Array.from({ length: 22 }, (_, index) => (index === 0 ? '#c23a34' : index % 2 ? '#aab1ba' : '#c5cbd3'));
  drawWires(context, dice, [right + 20, height * 0.7], [width * 0.44, height * 0.55], ribbon, 3);
  drawWires(context, dice, [right + 8, height * 0.34], [width * 0.52, height * 0.12], ['#e2b714', '#c9302a', '#17181b', '#17181b', '#e07a1f', '#e2b714'], 5);
  drawWires(context, dice, [right + 60, height * 0.38], [right + 40, height * 0.6], ['#e2b714', '#17181b', '#17181b', '#c9302a'], 5);
  box(context, right, height * 0.04, side1, height * 0.34, metal(context, right, 0, side1, height * 0.34, '#c4cad2', '#767d87'), '#24272c', 3);
  drawFan(context, right + side1 / 2, height * 0.16, Math.min(side1, height * 0.2) * 0.42, '#15171a');
  const warning = i18n.t('Shareware:cassebureau.warning');
  box(context, right + 10, height * 0.3, side1 - 20, 34, '#f6cf1c', '#7c6503', 2);
  context.fillStyle = '#1b1700';
  context.font = 'bold 10px Arial, sans-serif';
  warning.split('\n').forEach((line, index) => context.fillText(line, right + 18, height * 0.3 + 14 + index * 13, side1 - 36));
  box(context, right, height * 0.56, side1, height * 0.36, metal(context, right, height * 0.56, side1, height * 0.36, '#d6dbe1', '#8a919b'), '#24272c', 4);
  box(context, right + 14, height * 0.6, side1 - 28, height * 0.15, '#fbfbf7', '#9aa0a8', 2);
  context.fillStyle = '#23272d';
  context.font = 'bold 13px Arial, sans-serif';
  context.fillText(i18n.t('Shareware:cassebureau.disk'), right + 22, height * 0.6 + 22, side1 - 44);
  for (let bar = 0; bar < 26; bar += 1) context.fillRect(right + 22 + bar * 4, height * 0.6 + 34, dice(1, 3.2), Math.max(8, height * 0.05));
  disc(context, right + side1 / 2, height * 0.845, Math.min(side1, height * 0.2) * 0.3, '#aeb5be', '#6b727c', 2);

  // Poussière.
  for (let index = 0; index < (width * height) / 900; index += 1) {
    context.fillStyle = `rgba(214,208,196,${dice(0.04, 0.3).toFixed(2)})`;
    context.fillRect(dice(0, width), dice(0, height), dice(0.6, 2.2), dice(0.6, 1.6));
  }
};

/** Hauteur d'une puce de mémoire. */
const strideOf = (stick: number): number => stick / 8 - 7;

/** Neuf cases, une trouvaille par case. */
const placeFinds = (width: number, height: number, dice: Dice): Find[] => {
  const order = [...FINDS].sort(() => dice(-1, 1));
  return order.map((id, index) => ({
    id,
    x: Math.round(((index % 3) + 0.5) * (width / 3) + dice(-0.24, 0.24) * (width / 3)),
    y: Math.round((Math.floor(index / 3) + 0.5) * (height / 3) + dice(-0.2, 0.2) * (height / 3)),
  }));
};

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });

/** Dessine l'intérieur de la machine à la taille de l'écran ; la graine change la place des objets. */
export const drawInnards = async (width: number, height: number, ratio: number, seed: number): Promise<{ canvas: HTMLCanvasElement; finds: Find[] }> => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d')!;
  context.scale(ratio, ratio);
  drawMachine(context, width, height);
  const dice = diceOf(seed);
  const finds = placeFinds(width, height, dice);
  const pictures = await Promise.all(finds.map(({ id }) => loadImage(images[`./finds/${id}.svg`])));
  finds.forEach(({ id, x, y }, index) => {
    context.save();
    context.translate(x, y);
    context.rotate(dice(-0.35, 0.35));
    context.shadowColor = 'rgba(0,0,0,.65)';
    context.shadowBlur = 10 * ratio;
    context.shadowOffsetY = 5 * ratio;
    context.drawImage(pictures[index], -FIND_SIZE / 2, -FIND_SIZE / 2, FIND_SIZE, FIND_SIZE);
    context.shadowColor = 'transparent';
    context.fillStyle = id === 'note' ? '#24418f' : '#15171a';
    if (id === 'note') {
      context.rotate(-0.07);
      context.font = '13px "Comic Sans MS", "Segoe Print", cursive';
      (i18n.t('Shareware:cassebureau.password') as string).split('\n').forEach((line, at) => context.fillText(line, -30, -6 + at * 18, 62));
    } else if (id === 'card') {
      context.font = 'bold 15px Georgia, serif';
      context.fillText(i18n.t('Shareware:cassebureau.queen'), -25, -26);
    }
    context.restore();
  });
  return { canvas, finds };
};
