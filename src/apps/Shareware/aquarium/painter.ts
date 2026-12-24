/** Peint le bac : l'eau, le fond, les plantes, et les poissons découpés en tranches pour onduler. */
import { CHEST, Fish, MINITEL, SAND, Tank, TANK_HEIGHT } from './tank';

const drawings = {
  ...import.meta.glob<string>('./fish/*.svg', { eager: true, query: '?raw', import: 'default' }),
  ...import.meta.glob<string>('./decor/*.svg', { eager: true, query: '?raw', import: 'default' }),
};

export type Pictures = Map<string, HTMLImageElement>;
let pictures: Promise<Pictures> | null = null;

export const loadPictures = (): Promise<Pictures> =>
  (pictures ??= Promise.all(
    Object.entries(drawings).map(async ([path, source]) => {
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(source)}`;
      await image.decode();
      return [path.replace(/^.*\/|\.svg$/g, ''), image] as const;
    })
  ).then((entries) => new Map(entries)));

/** Ce qui s'écrit dans le bac. */
export interface TankWords {
  sign: string;
  minitel: string[];
}

interface Plant {
  /** Place, en fraction de la largeur. */
  at: number;
  height: number;
  color: [string, string];
  blades: { shift: number; lean: number; height: number; width: number; phase: number }[];
  isInFront: boolean;
}

const WATER: [number, string][] = [
  [0, '#7fd3ee'],
  [0.12, '#3fa9d6'],
  [0.5, '#1b74ab'],
  [0.86, '#0d4a78'],
  [1, '#0a3a60'],
];
/** Couches de profondeur : la même image, de plus en plus bleue. */
const HAZE = [0, 0.16, 0.32, 0.48, 0.72];
const HAZE_COLOR = '#1a6a9c';

const between = (low: number, high: number): number => low + Math.random() * (high - low);

const plant = (at: number, count: number, height: number, width: number, color: [string, string], isInFront = false): Plant => ({
  at,
  height,
  color,
  isInFront,
  blades: Array.from({ length: count }, (_, index) => ({
    shift: (index - (count - 1) / 2) * width * 1.5 + between(-3, 3),
    lean: (index - (count - 1) / 2) * 9 + between(-8, 8),
    height: height * between(0.62, 1),
    width: width * between(0.75, 1.15),
    phase: Math.random() * 6,
  })),
});

export class Painter {
  private readonly scale: number;
  private readonly back: HTMLCanvasElement;
  private readonly textures = new Map<string, HTMLCanvasElement>();
  private readonly plants = [
    plant(0.05, 7, 210, 11, ['#2f7d3a', '#7cc04a']),
    plant(0.33, 6, 150, 8, ['#8a2f4f', '#d0587c']),
    plant(0.57, 8, 236, 8, ['#1f6b45', '#58b26a']),
    plant(0.86, 7, 190, 12, ['#3f7f2a', '#a3cc4e']),
    plant(0, 4, 300, 20, ['#0c3a2c', '#14573c'], true),
    plant(1, 3, 250, 22, ['#0c3a2c', '#14573c'], true),
  ];

  constructor(private readonly images: Pictures, private readonly width: number, private readonly height: number, public words: TankWords) {
    this.scale = height / TANK_HEIGHT;
    this.back = this.paintBack();
  }

  draw(context: CanvasRenderingContext2D, tank: Tank): void {
    const { scale } = this;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    context.drawImage(this.back, 0, 0);
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const fish = [...tank.fish].sort((one, other) => other.depth - one.depth);
    const isBehind = ({ depth, species }: Fish) => depth > 0.55 || species.habit === 'passer';
    this.paintRays(context, tank);
    fish.filter(isBehind).forEach((each) => this.paintFish(context, each, tank.time));
    this.paintPlants(context, tank.time, false);
    this.paintMinitel(context, tank);
    this.paintChest(context, tank);
    this.paintCaustics(context, tank);
    this.paintFlakes(context, tank);
    fish.filter((each) => !isBehind(each)).forEach((each) => this.paintFish(context, each, tank.time));
    this.paintBubbles(context, tank);
    this.paintPlants(context, tank.time, true);
    this.paintSurface(context, tank);
  }

  private paintBack(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const context = canvas.getContext('2d')!;
    const { scale } = this;
    const width = this.width / scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const water = context.createLinearGradient(0, 0, 0, TANK_HEIGHT);
    WATER.forEach(([at, color]) => water.addColorStop(at, color));
    context.fillStyle = water;
    context.fillRect(0, 0, width, TANK_HEIGHT);

    // Des rochers au loin, noyés dans le bleu.
    const rock = this.images.get('rock')!;
    context.globalAlpha = 0.3;
    for (const [at, size] of [[0.02, 1.7], [0.42, 1.3], [0.78, 2]]) context.drawImage(rock, width * at - 60, SAND + 14 - 90 * size, 160 * size, 90 * size);
    context.globalAlpha = 1;

    const sand = context.createLinearGradient(0, SAND - 12, 0, TANK_HEIGHT);
    sand.addColorStop(0, '#7f9c98');
    sand.addColorStop(0.25, '#c2b487');
    sand.addColorStop(1, '#dcc58e');
    context.fillStyle = sand;
    context.beginPath();
    context.moveTo(0, TANK_HEIGHT);
    for (let x = 0; x <= width + 20; x += 20) context.lineTo(x, SAND - 4 + Math.sin(x / 90) * 5 + Math.sin(x / 37) * 2);
    context.lineTo(width, TANK_HEIGHT);
    context.fill();
    // Grains et petits cailloux.
    for (let index = 0; index < width * 1.6; index += 1) {
      const y = SAND + 6 + Math.random() ** 0.7 * 62;
      const size = between(0.4, 1.1) * (0.7 + (y - SAND) / 70);
      context.fillStyle = Math.random() < 0.5 ? 'rgb(255 246 214 / 45%)' : 'rgb(96 74 34 / 35%)';
      context.fillRect(Math.random() * width, y, size * 1.6, size);
    }
    for (let index = 0; index < width / 14; index += 1) {
      const y = SAND + 10 + Math.random() * 56;
      const size = between(2, 5) * (0.6 + (y - SAND) / 80);
      context.fillStyle = ['#a8b0ae', '#8d9793', '#cdbfa0', '#7c6f5c'][Math.floor(Math.random() * 4)];
      context.beginPath();
      context.ellipse(Math.random() * width, y, size * 1.3, size * 0.8, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.drawImage(rock, width * 0.55 - 66, SAND - 66, 150, 84);
    this.paintSign(context, width * 0.375);
    return canvas;
  }

  private paintSign(context: CanvasRenderingContext2D, x: number): void {
    const board = this.images.get('sign')!;
    context.save();
    context.translate(x, SAND - 44);
    context.drawImage(board, 0, 0, 96, 61);
    context.rotate(-0.04);
    context.fillStyle = '#3a240a';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const lines = this.words.sign.split('\n');
    context.font = 'bold 9.5px "Comic Sans MS", "Trebuchet MS", sans-serif';
    lines.forEach((line, index) => context.fillText(line, 47, 21 + (index - (lines.length - 1) / 2) * 11));
    context.restore();
  }

  /** Rayons du soleil depuis la surface. */
  private paintRays(context: CanvasRenderingContext2D, { time, width }: Tank): void {
    context.save();
    context.globalCompositeOperation = 'screen';
    for (let index = 0; index < 6; index += 1) {
      const x = (width / 5) * index + Math.sin(time * 0.17 + index * 1.7) * 36;
      const spread = 26 + Math.sin(time * 0.31 + index) * 12;
      const light = context.createLinearGradient(0, 0, 0, 380);
      light.addColorStop(0, `rgb(190 240 255 / ${0.2 + Math.sin(time * 0.6 + index * 2.1) * 0.07})`);
      light.addColorStop(1, 'rgb(190 240 255 / 0)');
      context.fillStyle = light;
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + spread, 0);
      context.lineTo(x + spread * 3 - 120, 380);
      context.lineTo(x - 150, 380);
      context.fill();
    }
    context.restore();
  }

  /** Reflets de la surface, qui courent sur le sable. */
  private paintCaustics(context: CanvasRenderingContext2D, { time, width }: Tank): void {
    context.save();
    context.globalCompositeOperation = 'screen';
    context.strokeStyle = 'rgb(220 250 255 / 16%)';
    context.lineWidth = 2;
    for (let row = 0; row < 4; row += 1) {
      context.beginPath();
      for (let x = 0; x <= width + 12; x += 12) {
        const y = SAND + 12 + row * 14 + Math.sin(x / 23 + time * 1.1 + row * 2) * 5 + Math.sin(x / 11 - time * 0.8 + row) * 2.5;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    context.restore();
  }

  private paintPlants(context: CanvasRenderingContext2D, time: number, isInFront: boolean): void {
    const width = this.width / this.scale;
    for (const { at, color, blades, isInFront: isFront } of this.plants) {
      if (isFront !== isInFront) continue;
      const base = isFront ? TANK_HEIGHT + 12 : SAND + 12;
      for (const blade of blades) {
        const x = width * at + blade.shift;
        const fill = context.createLinearGradient(0, base, 0, base - blade.height);
        fill.addColorStop(0, color[0]);
        fill.addColorStop(1, color[1]);
        context.fillStyle = fill;
        const points = Array.from({ length: 9 }, (_, index) => {
          const up = index / 8;
          const bend = Math.sin(time * 0.9 + blade.phase + up * 2.6) * 13 * up ** 1.4 + blade.lean * up;
          return { x: x + bend, y: base - blade.height * up, half: (blade.width / 2) * (1 - up ** 3) };
        });
        context.beginPath();
        points.forEach((point, index) => (index === 0 ? context.moveTo(point.x - point.half, point.y) : context.lineTo(point.x - point.half, point.y)));
        [...points].reverse().forEach((point) => context.lineTo(point.x + point.half, point.y));
        context.fill();
      }
    }
  }

  /** Le Minitel de sa tante marche encore, et compte les visites. */
  private paintMinitel(context: CanvasRenderingContext2D, { time, width }: Tank): void {
    const left = width * MINITEL.x - MINITEL.width / 2;
    context.drawImage(this.images.get('minitel')!, left, MINITEL.top - 8, MINITEL.width, MINITEL.width);
    context.save();
    context.translate(left + 67, MINITEL.top - 8 + 32);
    context.fillStyle = '#d8ecff';
    context.shadowColor = '#7fc4ff';
    context.shadowBlur = 4 * this.scale;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    this.words.minitel.forEach((line, index) => {
      context.font = `bold ${index === 0 ? 10 : 12}px "Lucida Console", "Courier New", monospace`;
      context.fillText(line, 0, index * 17, 80);
    });
    if (time % 1 < 0.55) context.fillRect(-38, 41, 6, 8);
    context.restore();
  }

  private paintChest(context: CanvasRenderingContext2D, { chest, width }: Tank): void {
    const size = 104;
    const lift = chest > 2.9 ? (3.2 - chest) * 3 : Math.min(1, chest * 2);
    context.drawImage(this.images.get(lift > 0.35 ? 'chest-open' : 'chest')!, width * CHEST.x - size / 2, CHEST.top, size, (size * 96) / 110);
  }

  private paintFlakes(context: CanvasRenderingContext2D, { flakes }: Tank): void {
    for (const { x, y, color, sway, age } of flakes) {
      context.globalAlpha = Math.min(1, (45 - age) / 4);
      context.fillStyle = color;
      context.beginPath();
      context.ellipse(x, y, 3, 1.8, sway + age * 0.6, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  private paintBubbles(context: CanvasRenderingContext2D, { bubbles }: Tank): void {
    context.lineWidth = 0.9;
    for (const { x, y, size } of bubbles) {
      context.fillStyle = 'rgb(210 244 255 / 22%)';
      context.strokeStyle = 'rgb(236 252 255 / 75%)';
      context.beginPath();
      context.arc(x, y, size, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.fillStyle = 'rgb(255 255 255 / 85%)';
      context.beginPath();
      context.arc(x - size * 0.35, y - size * 0.35, size * 0.22, 0, Math.PI * 2);
      context.fill();
    }
  }

  private paintSurface(context: CanvasRenderingContext2D, { time, width }: Tank): void {
    context.fillStyle = 'rgb(232 250 255 / 55%)';
    context.beginPath();
    context.moveTo(0, 0);
    for (let x = 0; x <= width + 14; x += 14) context.lineTo(x, 5 + Math.sin(x / 34 + time * 1.4) * 2 + Math.sin(x / 13 - time) * 1.2);
    context.lineTo(width, 0);
    context.fill();
  }

  /** Une image, à la bonne taille et bleuie par l'eau. */
  private texture(name: string, haze: number, length: number): HTMLCanvasElement {
    const key = `${name}-${haze}`;
    const known = this.textures.get(key);
    if (known) return known;
    const image = this.images.get(name)!;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(8, Math.ceil(length * this.scale));
    canvas.height = Math.max(8, Math.ceil((canvas.width * image.naturalHeight) / image.naturalWidth));
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    if (HAZE[haze] > 0) {
      context.globalCompositeOperation = 'source-atop';
      context.globalAlpha = HAZE[haze];
      context.fillStyle = HAZE_COLOR;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    this.textures.set(key, canvas);
    return canvas;
  }

  private paintFish(context: CanvasRenderingContext2D, fish: Fish, time: number): void {
    const { species, depth, puff, facing } = fish;
    const isAsleep = fish.nap > 0 && Math.hypot(fish.vx, fish.vy) < 9;
    const name = species.id === 'puffer' && puff > 0.45 ? 'puffer-big' : isAsleep ? 'catfish-asleep' : species.id;
    const haze = species.id === 'whale' ? 4 : Math.min(3, Math.round(depth * 3.4));
    const texture = this.texture(name, haze, species.length[1]);
    const length = fish.length * (1 - (species.habit === 'passer' ? 0 : depth * 0.32)) * (1 + puff * 0.3);
    const height = (length * texture.height) / texture.width;

    if (species.habit !== 'passer' && fish.y > 230) {
      const closeness = (fish.y - 230) / (SAND - 230);
      context.fillStyle = `rgb(20 40 40 / ${closeness * 0.2})`;
      context.beginPath();
      context.ellipse(fish.x, SAND + 30 - depth * 22, length * 0.36 * closeness, 5 * closeness, 0, 0, Math.PI * 2);
      context.fill();
    }

    context.save();
    context.translate(fish.x, fish.y);
    if (species.id === 'whale') context.globalAlpha = 0.4;
    // Vu de face le temps d'un demi-tour : mince, jamais invisible.
    context.scale(Math.sign(facing || 1) * Math.max(0.16, Math.abs(facing)), 1 + fish.belly * 0.1);
    if (species.habit === 'drift') {
      context.rotate(Math.sin(time * 1.1 + length) * 0.08);
      context.drawImage(texture, -length / 2, -height / 2, length, height);
      context.restore();
      return;
    }
    context.rotate(Math.max(-0.5, Math.min(0.5, Math.atan2(fish.vy, Math.abs(fish.vx) + 14))));
    const slices = length > 180 ? 30 : length > 50 ? 16 : 9;
    const speed = Math.min(1.6, 0.35 + Math.hypot(fish.vx, fish.vy) / 60);
    const swing = isAsleep ? 0.012 * length : length * (species.id === 'ray' ? 0.02 : 0.045) * speed;
    const sourceWidth = texture.width / slices;
    const sliceWidth = length / slices;
    for (let index = 0; index < slices; index += 1) {
      const toTail = 1 - (index + 0.5) / slices;
      const wave = Math.sin(fish.beat * 2.2 - toTail * 3.4) * swing * toTail ** 1.5;
      context.drawImage(texture, index * sourceWidth, 0, Math.min(sourceWidth + 1, texture.width - index * sourceWidth), texture.height, index * sliceWidth - length / 2, wave - height / 2, sliceWidth + 0.7, height);
    }
    context.restore();
  }
}
