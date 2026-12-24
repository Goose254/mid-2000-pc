/** Une écriture d'écolière, trait par trait, dans l'ordre où la main les fait. */

/**
 * Chaque trait est une suite de points « xy », en base 36 : y vaut 0 en haut d'un « l »,
 * 8 en haut d'un « a », 18 (« i ») sur la ligne et 25 (« p ») au plus bas d'un « p ».
 * Un point répété casse la courbe ; un point seul est un point.
 */
const GLYPHS: Record<string, string> = Object.fromEntries(
  `a:99682a0d2h5i8f99999fbi b:10090i0i0c488a9e6i2i0g c:8a582a0d2h5i9g d:99682a0d2h5i8g9d_90999fbi e:1d5d8b79481a0e2h5i9g
f:8260323a3i_0978 g:99682a0d2g5h8e99999k6p1n h:00090i0i0d488a8f9i i:181f3i_13 j:484k2p0n_43 k:00090i_781d1d8i l:10191f4i
m:080i0i0c386a6i6i6c98cacfei n:080i0i0c488a8f9i o:581a0d2h5i8g9c7948 p:080g0p0p0c488a9e6i2i0g q:99682a0d2h5i8f99999obm
r:080i0i0d3979 s:79481a4d7f4i0h t:323a3f5i8h_0878 u:080e3i7g88888fai v:084i4i98 w:083i3i6a6a9i9ic8 x:088i_880i
y:080d3g7e88888k5p1n z:0888880i0i8i A:0i5050ai_2c8c B:0i00005084581818799d6i0i C:a37131060c3h7ibg D:0i000050a5ac6i0i0i
E:9000000i0i9i_0979 F:9000000i_0979 G:a37131060c3h7iagabab6b H:000i_909i_0999 I:101i J:707d4i0f K:000i_8019199i L:000i0i8i
M:0i10106c6cb0b0ci N:0i00009i9i90 O:6013092g6iafb89250 P:0i000060946a0a Q:6013092g6iafb89250_7eci R:0i000060946919199i
S:925013388a9f5i0g T:00a0_505i U:000c4i8gaba0 V:005i5ia0 W:003i3i7272bibie0 X:009i_900i Y:005959a0_595i Z:0090900i0i9i
0:5012092g5i8g998250 1:0450505i 2:044083690i0i9i 3:02508438388a9e5i0g 4:600c0c9c_686i 5:8010100808579b8g4i0g 6:70260d3i8g8b490d
7:0090903i_1979 8:834013488d4i0d4883 9:8540043985858a5i -:0c5c .:1i ,:1h0l ':1014 !:101c_1i ?:0440834a4d_4i (:40060c4k ):00464c0k
/:0k80 &:9i2350741c3i9a +:0c8c_484g €:b38141161c4h8icg_0777_0b6b =:0a8a_0f8f °:3003366330 •:2d ::1b_1i ;:1b_1h0l _:0k9k *:3339_0468_6408 ":1014_4044`
    .split(/\s+/)
    .map((entry) => [entry[0], entry.slice(2)])
);
/** Accents, posés sur une minuscule ; sur une majuscule, ils montent. */
const MARKS: Record<string, string> = { '\u0301': '4672', '\u0300': '2256', '\u0302': '26424266', '\u0308': '24_64', '\u0327': '5i6l3n' };
const SWAPS: Record<string, string> = { '’': "'", '–': '-', '—': '-', '…': '...', '«': '"', '»': '"', œ: 'oe', Œ: 'OE' };

const [LINE, SPACE, GAP] = [18, 6, 3.2];
/** L'écriture penche un peu, et aucune lettre n'est tout à fait droite sur la ligne. */
const SLANT = 0.07;

type Point = [x: number, y: number];

export interface Stroke {
  d: string;
  /** Chemin que fait la pointe : c'est lui qui donne le temps d'écrire. */
  length: number;
}

const read = (stroke: string): Point[] => Array.from({ length: stroke.length / 2 }, (_, index) => [parseInt(stroke[index * 2], 36), parseInt(stroke[index * 2 + 1], 36)]);

/** Coupe le trait à ses points répétés : chaque morceau est une courbe douce. */
const pieces = (points: Point[]): Point[][] =>
  points.reduce<Point[][]>(
    (all, point, index) => {
      const before = points[index - 1];
      if (before && before[0] === point[0] && before[1] === point[1]) all.push([point]);
      else all[all.length - 1].push(point);
      return all;
    },
    [[]]
  );

const digits = (value: number): string => value.toFixed(1);

/** Une courbe qui passe par tous les points (Catmull-Rom, en Bézier). */
const curve = (points: Point[]): string =>
  points.slice(1).reduce((path, [x, y], index) => {
    const [from, before, after] = [points[index], points[index - 1] ?? points[index], points[index + 2] ?? [x, y]];
    const first = [from[0] + (x - before[0]) / 6, from[1] + (y - before[1]) / 6];
    const second = [x - (after[0] - from[0]) / 6, y - (after[1] - from[1]) / 6];
    return `${path}C${[...first, ...second, x, y].map(digits).join(' ')}`;
  }, '');

const ring = ([x, y]: Point, radius: number): Point[] => Array.from({ length: 7 }, (_, step) => [x + radius * Math.sin(step * 1.05), y - radius * Math.cos(step * 1.05)]);

/** Les traits d'un texte, posé sur la ligne y = 0, et sa largeur. `hasRings` : des ronds à la place des points sur les i. */
export const handwrite = (text: string, hasRings = false): { strokes: Stroke[]; width: number } => {
  const strokes: Stroke[] = [];
  let left = 0;
  const letters = [...text.replace(/[’–—…«»œŒ]/g, (letter) => SWAPS[letter])];
  letters.forEach((letter, index) => {
    const [base, mark] = [...letter.normalize('NFD')];
    const glyph = GLYPHS[base];
    if (!glyph) {
      left += SPACE;
      return;
    }
    const isUpper = base !== base.toLowerCase();
    const lift = Math.sin(index * 2.3) * 0.55;
    const drawn = glyph.split('_').map((stroke) => ({ points: read(stroke), rise: 0 }));
    // Un « î » perd son point.
    if (mark && (base === 'i' || base === 'j')) drawn.pop();
    if (MARKS[mark]) drawn.push(...MARKS[mark].split('_').map((stroke) => ({ points: read(stroke), rise: isUpper && mark !== '\u0327' ? 8 : 0 })));
    const width = Math.max(...drawn[0].points.map(([x]) => x), ...(drawn[1]?.points.map(([x]) => x) ?? []));
    for (const { points: raw, rise } of drawn) {
      const isDot = raw.length === 1;
      const points = (isDot && hasRings && /[ij]/.test(base) ? ring(raw[0], 1.9) : raw).map(([x, y]): Point => {
        const height = y - LINE - rise + lift;
        return [left + x - height * SLANT, height];
      });
      const [[x, y]] = points;
      const length = points.slice(1).reduce((sum, [toX, toY], step) => sum + Math.hypot(toX - points[step][0], toY - points[step][1]), 0);
      strokes.push({ d: `M${digits(x)} ${digits(y)}${points.length === 1 ? 'h.1' : pieces(points).map(curve).join('')}`, length: Math.max(1, length) });
    }
    left += width + GAP;
  });
  return { strokes, width: Math.max(0, left - GAP) };
};
