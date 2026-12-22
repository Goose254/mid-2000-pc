/** Décor fixe de la table, dessiné une fois pour toutes à chaque changement d'échelle. */
import { isFacing, scaleAt, SCREEN_RAILS, screenX, screenY, VIEW_HEIGHT, VIEW_WIDTH } from './projection';
import {
  ARCH, CAVE_HOOD, DRUM_BOX, DRUM_X, FLAG_BOTTOM, FLAG_DIVIDERS_X, FLAG_TOP, GATE, HOLES, LANE_X, LEFT_GUIDE, LEFT_HORN, LEFT_RAMP_BODY, LEFT_SLING,
  LIGHTHOUSE, RAILS, RIGHT_GUIDE, RIGHT_HORN, RIGHT_RAMP_BODY, RIGHT_SLING, SPINNER_GUIDE, TABLE_HEIGHT, TABLE_WIDTH,
} from './table';

type Context = CanvasRenderingContext2D;
type Points = readonly (readonly [number, number])[];

export const COLORS = {
  paper: '#efe3c2', shallow: '#cfdcc9', deep: '#a9c8cc', land: '#d9bd84', ink: '#3b4a5a', faint: 'rgba(59,74,90,0.35)', red: '#c8352b', green: '#1f7f5c',
  brass: '#d9a441', brassDark: '#7d5517', brassLight: '#ffe6a3', wood: '#6a3b1e', woodDark: '#3a1d0e', woodLight: '#93592f', night: '#101c30',
} as const;

export const trace = (context: Context, points: Points, z = 0, isClosed = true): void => {
  context.beginPath();
  for (let index = 0; index < points.length; index += 1) context.lineTo(screenX(points[index][0], points[index][1], z), screenY(points[index][1], z));
  if (isClosed) context.closePath();
};

const line = (context: Context, points: Points, color: string, width: number, z = 0): void => {
  trace(context, points, z, false);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
};

const isClockwise = (points: Points): boolean =>
  points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0) > 0;

/** Bloc à base polygonale : ses faces visibles, puis son dessus. */
export const slab = (context: Context, points: Points, height: number, top: string, side: string, base = 0): void => {
  const turn = isClockwise(points) ? 1 : -1;
  context.fillStyle = side;
  for (let index = 0; index < points.length; index += 1) {
    const [ax, ay] = points[index];
    const [bx, by] = points[(index + 1) % points.length];
    if (!isFacing((ax + bx) / 2, (ay + by) / 2, turn * (by - ay), turn * (ax - bx))) continue;
    context.beginPath();
    context.moveTo(screenX(ax, ay, base), screenY(ay, base));
    context.lineTo(screenX(bx, by, base), screenY(by, base));
    context.lineTo(screenX(bx, by, height), screenY(by, height));
    context.lineTo(screenX(ax, ay, height), screenY(ay, height));
    context.fill();
  }
  trace(context, points, height);
  context.fillStyle = top;
  context.fill();
};

/** Mur droit, épais de `thickness`. */
const bar = (context: Context, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], thickness: number, height: number, top: string, side: string): void => {
  const length = Math.hypot(bx - ax, by - ay);
  const nx = ((by - ay) / length) * (thickness / 2);
  const ny = (-(bx - ax) / length) * (thickness / 2);
  slab(context, [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]], height, top, side);
};

const bars = (context: Context, points: Points, thickness: number, height: number, top: string, side: string): void => {
  for (let index = 1; index < points.length; index += 1) bar(context, points[index - 1], points[index], thickness, height, top, side);
};

/** Tronc de cône vertical éclairé de la gauche. */
export const frustum = (context: Context, x: number, y: number, r0: number, z0: number, r1: number, z1: number, [red, green, blue]: readonly [number, number, number], cap?: string): void => {
  const sides = 20;
  for (let side = 0; side < sides; side += 1) {
    const from = (side / sides) * Math.PI;
    const to = ((side + 1.15) / sides) * Math.PI;
    const light = 0.5 + 0.62 * Math.max(0, Math.cos((from + to) / 2 - 2.15)) ** 1.4;
    context.fillStyle = `rgb(${Math.min(255, red * light)},${Math.min(255, green * light)},${Math.min(255, blue * light)})`;
    context.beginPath();
    for (const [angle, radius, z] of [[from, r0, z0], [to, r0, z0], [to, r1, z1], [from, r1, z1]]) {
      const py = y + radius * Math.sin(angle);
      context.lineTo(screenX(x + radius * Math.cos(angle), py, z), screenY(py, z));
    }
    context.fill();
  }
  if (cap) disc(context, x, y, r1, z1, cap);
};

/** Disque posé à plat. */
export const disc = (context: Context, x: number, y: number, radius: number, z: number, fill: string): void => {
  const scale = scaleAt(y, z);
  context.beginPath();
  context.ellipse(screenX(x, y, z), screenY(y, z), radius * scale, radius * scale * 0.86, 0, 0, 2 * Math.PI);
  context.fillStyle = fill;
  context.fill();
};

/** Dessine dans le plan de la table : `draw` travaille en unités, autour de (x, y). */
export const onFloor = (context: Context, x: number, y: number, angle: number, draw: (context: Context) => void): void => {
  const scale = scaleAt(y);
  context.save();
  context.translate(screenX(x, y), screenY(y));
  context.transform(scale, 0, ((x - TABLE_WIDTH / 2) * 0.0003) * scale, scale * 0.86, 0, 0);
  context.rotate(angle);
  draw(context);
  context.restore();
};

/** Suite pseudo-aléatoire fixe : le décor est le même à chaque ouverture. */
const sequence = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const blob = (x: number, y: number, rx: number, ry: number, rough: number, seed: number): [number, number][] => {
  const random = sequence(seed);
  const phases = [random() * 6, random() * 6, random() * 6];
  return Array.from({ length: 60 }, (_, step) => {
    const angle = (step / 60) * 2 * Math.PI;
    const wave = 1 + rough * (Math.sin(3 * angle + phases[0]) * 0.5 + Math.sin(5 * angle + phases[1]) * 0.3 + Math.sin(9 * angle + phases[2]) * 0.2);
    return [x + rx * wave * Math.cos(angle), y + ry * wave * Math.sin(angle)];
  });
};

/** Îles et hauts-fonds : centre, rayons, graine. */
const LANDS = [[335, 252, 58, 52, 11], [14, 470, 44, 74, 5], [392, 452, 48, 60, 8]] as const;

const drawChart = (context: Context): void => {
  trace(context, [...ARCH, [6, TABLE_HEIGHT], [TABLE_WIDTH - 6, TABLE_HEIGHT]]);
  context.save();
  context.clip();
  const sea = context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sea.addColorStop(0, COLORS.deep);
  sea.addColorStop(0.55, COLORS.shallow);
  sea.addColorStop(1, COLORS.paper);
  context.fillStyle = sea;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Quadrillage des méridiens et des parallèles.
  for (let x = 40; x < TABLE_WIDTH; x += 80) line(context, [[x, 0], [x, TABLE_HEIGHT]], COLORS.faint, 0.6);
  for (let y = 50; y < TABLE_HEIGHT; y += 80) line(context, [[0, y], [TABLE_WIDTH, y]], COLORS.faint, 0.6);

  // Lignes de fond autour des terres, puis les terres.
  for (const [x, y, rx, ry, seed] of LANDS) {
    for (const [grow, color] of [[1.75, 'rgba(255,255,255,0.22)'], [1.38, 'rgba(255,255,255,0.32)']] as const) {
      trace(context, blob(x, y, rx * grow, ry * grow, 0.16, seed));
      context.fillStyle = color;
      context.fill();
      context.strokeStyle = COLORS.faint;
      context.lineWidth = 0.7;
      context.stroke();
    }
    trace(context, blob(x, y, rx, ry, 0.18, seed));
    context.fillStyle = COLORS.land;
    context.fill();
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 1;
    context.stroke();
  }

  // Sondes : la profondeur en chiffres, comme sur une vraie carte.
  const random = sequence(77);
  context.fillStyle = 'rgba(59,74,90,0.55)';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (let count = 0; count < 110; count += 1) {
    const x = 18 + random() * 375;
    const y = 40 + random() * 760;
    if (LANDS.some(([lx, ly, rx, ry]) => Math.hypot((x - lx) / rx, (y - ly) / ry) < 1.15)) continue;
    onFloor(context, x, y, -0.15, () => {
      context.font = 'italic 8px Georgia, serif';
      context.fillText(String(Math.round(4 + random() * 60)), 0, 0);
    });
  }

  // Vaguelettes gravées.
  context.strokeStyle = 'rgba(40,90,110,0.35)';
  context.lineWidth = 0.9;
  for (let count = 0; count < 34; count += 1) {
    onFloor(context, 20 + random() * 370, 70 + random() * 500, 0, () => {
      context.beginPath();
      context.moveTo(-9, 0);
      context.quadraticCurveTo(-4.5, -5, 0, 0);
      context.quadraticCurveTo(4.5, -5, 9, 0);
      context.stroke();
    });
  }
  drawCompass(context);
  context.restore();
};

/** Rose des vents, entre les batteurs et le tourbillon. */
const drawCompass = (context: Context): void =>
  onFloor(context, 203, 566, 0, () => {
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 0.8;
    for (const radius of [46, 42, 20]) {
      context.beginPath();
      context.arc(0, 0, radius, 0, 2 * Math.PI);
      context.stroke();
    }
    for (let mark = 0; mark < 32; mark += 1) {
      const angle = (mark * Math.PI) / 16;
      context.beginPath();
      context.moveTo(42 * Math.cos(angle), 42 * Math.sin(angle));
      context.lineTo(46 * Math.cos(angle), 46 * Math.sin(angle));
      context.stroke();
    }
    for (const [offset, reach, dark] of [[Math.PI / 4, 30, '#6b7f8c'], [0, 52, COLORS.red]] as const) {
      for (let point = 0; point < 4; point += 1) {
        const angle = offset + (point * Math.PI) / 2;
        for (const side of [-1, 1]) {
          context.beginPath();
          context.moveTo(0, 0);
          context.lineTo(reach * Math.cos(angle), reach * Math.sin(angle));
          context.lineTo(10 * Math.cos(angle + (side * Math.PI) / 4), 10 * Math.sin(angle + (side * Math.PI) / 4));
          context.closePath();
          context.fillStyle = side < 0 ? dark : COLORS.paper;
          context.fill();
          context.stroke();
        }
      }
    }
  });

const woodGradient = (context: Context): CanvasGradient => {
  const wood = context.createLinearGradient(0, 0, VIEW_WIDTH, 0);
  wood.addColorStop(0, COLORS.woodDark);
  wood.addColorStop(0.06, COLORS.woodLight);
  wood.addColorStop(0.5, COLORS.wood);
  wood.addColorStop(0.94, COLORS.woodLight);
  wood.addColorStop(1, COLORS.woodDark);
  return wood;
};

/** Meuble, carte, murs bas : tout ce que la bille recouvre. */
export const drawFloor = (context: Context): void => {
  const sky = context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, '#0a1322');
  sky.addColorStop(1, '#1c2f4a');
  context.fillStyle = sky;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Le meuble : un cadre de bois autour du fronton arrondi.
  const frame: [number, number][] = [
    ...ARCH.map(([x, y]): [number, number] => [TABLE_WIDTH / 2 + (x - TABLE_WIDTH / 2) * 1.055, 220 + (y - 220) * 1.055]),
    [-6, TABLE_HEIGHT + 4],
    [TABLE_WIDTH + 6, TABLE_HEIGHT + 4],
  ];
  trace(context, frame, 14);
  context.fillStyle = woodGradient(context);
  context.fill();
  context.strokeStyle = COLORS.brassDark;
  context.lineWidth = 1.5;
  context.stroke();
  drawChart(context);

  // Face intérieure du cadre, puis son liseré de laiton.
  const inner: Points = [[TABLE_WIDTH - 6, TABLE_HEIGHT], ...ARCH, [6, TABLE_HEIGHT]];
  for (let index = 1; index < inner.length; index += 1) {
    const [ax, ay] = inner[index - 1];
    const [bx, by] = inner[index];
    context.fillStyle = ay < 220 ? '#4a2712' : ax < 200 ? '#5b3118' : '#3f2010';
    context.beginPath();
    context.moveTo(screenX(ax, ay), screenY(ay));
    context.lineTo(screenX(bx, by), screenY(by));
    context.lineTo(screenX(bx, by, 14), screenY(by, 14));
    context.lineTo(screenX(ax, ay, 14), screenY(ay, 14));
    context.fill();
  }
  line(context, inner, COLORS.brass, 2, 14);

  drawLane(context);
  drawHoles(context);
  bars(context, GATE, 2, 12, COLORS.brassLight, COLORS.brass);
  for (const x of FLAG_DIVIDERS_X) bar(context, [x, FLAG_TOP], [x, FLAG_BOTTOM], 5, 14, COLORS.brassLight, COLORS.brassDark);
  bars(context, SPINNER_GUIDE, 5, 14, COLORS.brassLight, COLORS.brassDark);

  // Socles des passerelles : de la pierre de jetée.
  for (const body of [LEFT_RAMP_BODY, RIGHT_RAMP_BODY]) slab(context, body, 12, '#8e8f8a', '#5a5c5c');
  slab(context, [[6, 402], [DRUM_X - 3, 422], [DRUM_X - 3, 498], [6, 526]], 14, COLORS.wood, COLORS.woodDark);
  for (const [a, b] of DRUM_BOX) bar(context, a, b, 4, 15, COLORS.brassLight, COLORS.brassDark);
  slab(context, [CAVE_HOOD[0], CAVE_HOOD[1], [370, 420], [LANE_X, 402]], 20, '#6d6a63', '#3d3b38');
  for (const [horn, x] of [[LEFT_HORN, -1], [RIGHT_HORN, 1]] as const) bar(context, [horn[0][0] - x, horn[0][1]], [horn[1][0] - x, horn[1][1]], 6, 17, '#f4f1e6', COLORS.red);

  for (const guide of [LEFT_GUIDE, RIGHT_GUIDE]) bars(context, guide, 5, 13, COLORS.brassLight, COLORS.brassDark);
  for (const sling of [LEFT_SLING, RIGHT_SLING]) {
    slab(context, sling, 13, COLORS.red, '#7c1d17');
    line(context, [...sling, sling[0]], '#f6efe0', 2.5, 13);
  }

  // Tablier : la perte de bille passe dessous.
  slab(context, [[6, 812], [150, TABLE_HEIGHT - 6], [256, TABLE_HEIGHT - 6], [LANE_X - 2, 812], [LANE_X - 2, TABLE_HEIGHT], [6, TABLE_HEIGHT]], 12, COLORS.wood, COLORS.woodDark);
};

const drawLane = (context: Context): void => {
  trace(context, [[LANE_X, 230], [434, 230], [434, TABLE_HEIGHT], [LANE_X, TABLE_HEIGHT]]);
  context.fillStyle = 'rgba(16,28,48,0.5)';
  context.fill();
  for (let y = 300; y < 720; y += 60) line(context, [[409, y + 9], [417, y], [425, y + 9]], 'rgba(255,230,163,0.7)', 1.6);
  bar(context, [LANE_X, 212], [LANE_X, TABLE_HEIGHT], 4, 14, COLORS.brassLight, COLORS.brassDark);
};

const drawHoles = (context: Context): void => {
  const [cave, maelstrom] = HOLES;
  disc(context, cave.x, cave.y, 18, 0, '#7a7468');
  disc(context, cave.x, cave.y, 13, 0, '#0b0f16');
  // Le tourbillon fermé n'est qu'un dessin sur la carte.
  onFloor(context, maelstrom.x, maelstrom.y, 0, () => {
    context.strokeStyle = 'rgba(40,90,110,0.7)';
    context.lineWidth = 1.3;
    for (let arm = 0; arm < 3; arm += 1) {
      context.beginPath();
      for (let step = 0; step <= 24; step += 1) {
        const angle = (arm * 2 * Math.PI) / 3 + step * 0.16;
        context.lineTo((5 + step) * Math.cos(angle), (5 + step) * Math.sin(angle));
      }
      context.stroke();
    }
  });
};

/** Phare et passerelles : tout ce qui passe au-dessus de la bille. */
export const drawOverhead = (context: Context): void => {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  // Ombres portées sur la carte.
  context.globalAlpha = 0.16;
  for (const { ground } of SCREEN_RAILS) strokePart(context, ground, 0, ground.length - 1, '#101c30', 9);
  context.globalAlpha = 1;

  drawRail(context, 0, () => true);
  // L'escalier tourne autour du phare : la partie du fond d'abord.
  drawRail(context, 1, (y) => y < LIGHTHOUSE.y);
  drawLighthouse(context);
  drawRail(context, 1, (y) => y >= LIGHTHOUSE.y);
};

const strokePart = (context: Context, points: readonly [number, number][], from: number, to: number, color: string, width: number): void => {
  context.beginPath();
  for (let index = from; index <= to; index += 1) context.lineTo(points[index][0], points[index][1]);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
};

const drawRail = (context: Context, rail: number, isShown: (y: number) => boolean): void => {
  const { left, right } = SCREEN_RAILS[rail];
  const { y } = RAILS[rail];
  for (let index = 1; index < left.length; index += 1) {
    if (!isShown((y[index - 1] + y[index]) / 2)) continue;
    // La rampe d'accès est pleine et translucide ; plus haut, il ne reste que les fils.
    if (index < 14) {
      context.beginPath();
      for (const [px, py] of [left[index - 1], left[index], right[index], right[index - 1]]) context.lineTo(px, py);
      context.fillStyle = rail === 0 ? 'rgba(31,127,92,0.55)' : 'rgba(200,53,43,0.5)';
      context.fill();
    } else if (index % 4 === 0) {
      context.beginPath();
      context.moveTo(...left[index]);
      context.lineTo(...right[index]);
      context.strokeStyle = COLORS.brassDark;
      context.lineWidth = 1.6;
      context.stroke();
    }
    for (const wire of [left, right]) {
      strokePart(context, wire, index - 1, index, COLORS.brassDark, 3.4);
      strokePart(context, wire, index - 1, index, COLORS.brass, 2);
    }
  }
  for (const wire of [left, right]) {
    for (let index = 1; index < wire.length; index += 1) {
      if (isShown((y[index - 1] + y[index]) / 2)) strokePart(context, wire, index - 1, index, COLORS.brassLight, 0.7);
    }
  }
};

export const LAMP_Z = 118;

const drawLighthouse = (context: Context): void => {
  const { x, y, radius } = LIGHTHOUSE;
  const white = [236, 230, 214] as const;
  const red = [206, 60, 48] as const;
  frustum(context, x, y, radius, 0, radius - 1, 12, [126, 124, 116], '#a5a299');
  // Tour à bandes, qui s'affine.
  const bands = 5;
  for (let band = 0; band < bands; band += 1) {
    const at = (step: number) => ({ r: 20 - (step * 8) / bands, z: 12 + (step * 88) / bands });
    const low = at(band);
    const high = at(band + 1);
    frustum(context, x, y, low.r, low.z, high.r, high.z, band % 2 ? red : white);
  }
  frustum(context, x, y, 16, 98, 16, 102, [70, 74, 84], '#4d525e');
  frustum(context, x, y, 9, 102, 9, 124, [255, 226, 130]);
  frustum(context, x, y, 13, 124, 2, 140, red, '#7c1d17');
};
