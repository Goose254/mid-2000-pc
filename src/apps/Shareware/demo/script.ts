/** Le déroulé de la Démo : huit tableaux calés sur la musique, et le texte qui défile. */
export const BEAT = 60 / 128;
/** Temps par mesure. */
const BAR = 4;

export const SCENES = [
  { id: 'gas', bars: 4 },
  { id: 'potato', bars: 8 },
  { id: 'tunnel', bars: 8 },
  { id: 'cream', bars: 8 },
  { id: 'cheese', bars: 5 },
  { id: 'oven', bars: 8 },
  { id: 'cloth', bars: 8 },
  { id: 'dish', bars: 8 },
] as const;
export type SceneId = (typeof SCENES)[number]['id'];

/** Temps où commence un tableau. */
export const startOf = (id: SceneId): number => {
  let beats = 0;
  for (const scene of SCENES) {
    if (scene.id === id) break;
    beats += scene.bars * BAR;
  }
  return beats;
};
export const beatsOf = (id: SceneId): number => SCENES.find((scene) => scene.id === id)!.bars * BAR;
export const TOTAL_BEATS = SCENES.reduce((sum, { bars }) => sum + bars * BAR, 0);
export const DURATION = TOTAL_BEATS * BEAT;

/** Allumage du gaz, premier coup de couteau et « NON », en temps depuis le début de leur tableau. */
export const IGNITION = 8;
export const KNIFE = 24;
export const SLAM = 16;

const every = (from: number, to: number, step = 1): number[] => Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, index) => from + index * step);

/** Coups de grosse caisse, puis de caisse claire : la musique et l'image lisent les mêmes. */
export const DRUMS: Record<SceneId, { kicks: number[]; snares: number[] }> = {
  gas: { kicks: [IGNITION, 10, 12, 14], snares: [] },
  potato: { kicks: every(0, 24), snares: every(KNIFE, 32) },
  tunnel: { kicks: every(0, 31), snares: every(1, 32, 2) },
  cream: { kicks: every(0, 32), snares: every(1, 32, 2) },
  cheese: { kicks: [SLAM], snares: [] },
  oven: { kicks: every(0, 31), snares: [...every(1, 30, 2), 30, 30.5, 31, 31.5] },
  cloth: { kicks: every(0, 8).flatMap((bar) => [0, 1.5, 2.5].map((beat) => bar * BAR + beat)), snares: every(1, 32, 2) },
  dish: { kicks: every(0, 16), snares: every(1, 16, 2) },
};

/** Force d'un coup qui s'éteint : 1 quand il tombe. */
const punch = (hits: number[], beat: number, decay: number): number => {
  let last = -Infinity;
  for (const hit of hits) if (hit <= beat && hit > last) last = hit;
  return Math.exp(-decay * (beat - last));
};

export interface Moment {
  scene: SceneId;
  /** Secondes, puis temps, depuis le début du tableau. */
  time: number;
  beat: number;
  kick: number;
  snare: number;
  /** Éclair du changement de tableau, et noir de la fin, de 0 à 1. */
  flash: number;
  fade: number;
}

export const momentAt = (seconds: number): Moment => {
  const at = Math.min(Math.max(seconds, 0), DURATION - 1e-3) / BEAT;
  let from = 0;
  for (const { id, bars } of SCENES) {
    const beats = bars * BAR;
    if (at < from + beats) {
      const beat = at - from;
      const { kicks, snares } = DRUMS[id];
      const isCut = id !== 'gas' && id !== 'cheese';
      return {
        scene: id,
        time: beat * BEAT,
        beat,
        kick: punch(kicks, beat, 3.2),
        snare: punch(snares, beat, 4),
        flash: (isCut ? 0.75 : 0) * Math.exp(-3.5 * beat) + (id === 'cheese' ? 0.6 * punch([SLAM], beat, 5) : 0),
        fade: id === 'dish' ? Math.min(1, Math.max(0, (beat - 28) / 3.5)) : 0,
      };
    }
    from += beats;
  }
  throw new Error('Démo : moment hors du déroulé');
};

/** Largeur d'un caractère de la police DOS, et caractères par ligne de l'image des textes. */
export const CHAR = 9;
export const PER_LINE = 112;
/** Caractères qui défilent par seconde. */
const SPEED = 10.5;
const SCROLL_FROM = startOf('potato') * BEAT;

export const scrollAt = (seconds: number): number => Math.max(0, seconds - SCROLL_FROM) * SPEED * CHAR;

/** Première colonne du texte d'un tableau : il entre à droite quand le tableau commence. */
export const columnOf = (id: SceneId): number => Math.round((startOf(id) * BEAT - SCROLL_FROM) * SPEED);

/** Met bout à bout les textes des tableaux, chacun à sa place. */
export const joinScroll = (texts: Partial<Record<SceneId, string>>): string =>
  SCENES.reduce((line, { id }) => {
    const text = texts[id];
    return text ? line.padEnd(columnOf(id)) + text : line;
  }, '');

/** Tout ce qui s'écrit dans la Démo. */
export interface Words {
  scroll: Partial<Record<SceneId, string>>;
  /** Mots écrits en carreaux sur le mur. */
  wall: Partial<Record<SceneId, string>>;
  present: string;
  hello: string[];
  end: string[];
  /** Ce qu'on répond au gruyère, de plus en plus sec. */
  cheese: string[];
}

export interface Label {
  word: string;
  /** Milieu du mot, de 0 à 1. */
  x: number;
  y: number;
  /** Côté d'un de ses pixels, en pixels du texte défilant. */
  scale: number;
  alpha?: number;
}

/** Temps pendant lequel un nom reste à l'écran. */
const HELLO = 3;

/** Les mots posés sur l'image à cet instant. */
export const labelsAt = ({ scene, beat }: Moment, { present, hello, end }: Words): Label[] => {
  if (scene === 'gas') return beat >= 11 ? [{ word: present, x: 0.5, y: 0.88, scale: 1, alpha: Math.min(1, beat - 11) }] : [];
  if (scene === 'cloth') {
    const index = Math.floor(beat / HELLO);
    const age = beat - index * HELLO;
    if (index >= hello.length) return [];
    // Un nom trop long se met sur deux lignes ; chacun arrive en grand et se pose, à gauche puis à droite.
    const lines = hello[index].length > 9 ? hello[index].split(' ') : [hello[index]];
    const scale = 2 + 5 * Math.exp(-9 * age);
    return lines.map((word, row) => ({ word, x: index % 2 === 0 ? 0.24 : 0.76, y: 0.34 + (row - (lines.length - 1) / 2) * 0.3, scale, alpha: Math.min(1, age * 5, (HELLO - age) * 4) }));
  }
  if (scene === 'dish') {
    const index = Math.floor((beat - 3) / 8);
    const age = (beat - 3) % 8;
    return index >= 0 && index < end.length ? [{ word: end[index], x: 0.5, y: 0.9, scale: 1, alpha: Math.min(1, age, 7.6 - age) }] : [];
  }
  return [];
};

/** Secondes depuis que le « NON » a fait tomber le texte ; 0 avant. */
export const fallAt = ({ scene, beat }: Moment): number => (scene === 'cheese' && beat > SLAM ? (beat - SLAM) * BEAT : 0);

/** Les mots à ranger dans l'image des textes, une fois chacun. */
export const wordsOf = ({ wall, present, hello, end, cheese }: Words): string[] => [
  ...new Set([...Object.values(wall), present, ...hello.flatMap((name) => (name.length > 9 ? name.split(' ') : [name])), ...end, ...cheese]),
];
