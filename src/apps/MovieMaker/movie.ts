import { imageSource } from '@/common/wallpapers';

/** Effets vidéo : filtre, ou mouvement pendant tout le clip. */
export const EFFECTS = ['none', 'fadeIn', 'fadeOut', 'grayscale', 'sepia', 'mirror', 'zoomIn', 'zoomOut'] as const;
export type Effect = (typeof EFFECTS)[number];

/** Transitions vidéo : comment un clip remplace le précédent. */
export const TRANSITIONS = ['none', 'fade', 'slide', 'wipe', 'circle', 'bars', 'zoom'] as const;
export type Transition = (typeof TRANSITIONS)[number];

export interface Clip {
  id: number;
  kind: 'picture' | 'title';
  /** Image du disque. */
  path?: string;
  text?: string;
  subtitle?: string;
  background?: string;
  seconds: number;
  effect: Effect;
  transition: Transition;
}

export interface Movie {
  clips: Clip[];
  /** Morceau joué pendant tout le film. */
  music: string | null;
}

export const EMPTY_MOVIE: Movie = { clips: [], music: null };
export const PICTURE_SECONDS = 5;
export const TITLE_SECONDS = 3.5;
export const TRANSITION_SECONDS = 1;
export const MIN_SECONDS = 1;
export const MAX_SECONDS = 60;

export const PROJECT_EXTENSION = 'mswmm';
export const MOVIE_EXTENSION = 'wmv';

export const nextClipId = ({ clips }: Movie): number => Math.max(0, ...clips.map(({ id }) => id)) + 1;

export const movieDuration = ({ clips }: Movie): number => clips.reduce((sum, { seconds }) => sum + seconds, 0);

export const clipStart = ({ clips }: Movie, index: number): number => clips.slice(0, index).reduce((sum, { seconds }) => sum + seconds, 0);

export interface Frame {
  clip: Clip;
  index: number;
  /** Avancée dans le clip, de 0 à 1. */
  progress: number;
  /** Le clip précédent, tant que la transition le laisse voir. */
  previous: Clip | null;
  /** Avancée de la transition, de 0 à 1. */
  transition: number;
}

/** Ce qu'on voit à cet instant ; `null` pour un film vide. À la fin, la dernière image reste. */
export const frameAt = (movie: Movie, time: number): Frame | null => {
  const { clips } = movie;
  if (clips.length === 0) return null;
  let start = 0;
  let index = 0;
  while (index < clips.length - 1 && time >= start + clips[index].seconds) {
    start += clips[index].seconds;
    index += 1;
  }
  const clip = clips[index];
  const elapsed = Math.min(clip.seconds, Math.max(0, time - start));
  const length = Math.min(TRANSITION_SECONDS, clip.seconds);
  const isChanging = index > 0 && clip.transition !== 'none' && elapsed < length;
  return { clip, index, progress: elapsed / clip.seconds, previous: isChanging ? clips[index - 1] : null, transition: isChanging ? elapsed / length : 1 };
};

/** Insère un clip à cette place. */
export const insertClip = (movie: Movie, clip: Omit<Clip, 'id'>, index = movie.clips.length): Movie => ({
  ...movie,
  clips: [...movie.clips.slice(0, index), { ...clip, id: nextClipId(movie) }, ...movie.clips.slice(index)],
});

/** Déplace un clip ; `index` est sa place parmi les clips actuels. */
export const moveClip = (movie: Movie, id: number, index: number): Movie => {
  const from = movie.clips.findIndex((clip) => clip.id === id);
  if (from < 0) return movie;
  const others = movie.clips.filter((clip) => clip.id !== id);
  others.splice(from < index ? index - 1 : index, 0, movie.clips[from]);
  return { ...movie, clips: others };
};

export const updateClip = (movie: Movie, id: number, changes: Partial<Clip>): Movie => ({
  ...movie,
  clips: movie.clips.map((clip) => (clip.id === id ? { ...clip, ...changes } : clip)),
});

export const removeClip = (movie: Movie, id: number): Movie => ({ ...movie, clips: movie.clips.filter((clip) => clip.id !== id) });

export const clampSeconds = (seconds: number): number => Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.round(seconds * 4) / 4));

const isClip = (value: unknown): value is Clip => {
  const clip = value as Partial<Clip> | null;
  return (
    typeof clip === 'object' &&
    clip !== null &&
    typeof clip.id === 'number' &&
    typeof clip.seconds === 'number' &&
    clip.seconds > 0 &&
    (EFFECTS as readonly unknown[]).includes(clip.effect) &&
    (TRANSITIONS as readonly unknown[]).includes(clip.transition) &&
    (clip.kind === 'title' ? typeof clip.text === 'string' : clip.kind === 'picture' && typeof clip.path === 'string')
  );
};

export const writeMovie = (movie: Movie): string => JSON.stringify({ format: 'mswmm', ...movie });

/** Relit un projet ou un film ; lève si le fichier n'en est pas un. */
export const readMovie = (content: string): Movie => {
  let data: Partial<Movie> & { format?: string };
  try {
    data = JSON.parse(content) as typeof data;
  } catch {
    throw new Error('invalid');
  }
  if (data?.format !== 'mswmm' || !Array.isArray(data.clips) || !data.clips.every(isClip)) throw new Error('invalid');
  return { clips: data.clips, music: typeof data.music === 'string' ? data.music : null };
};

/** Image d'un clip ; `null` si elle a quitté le disque. */
export const clipSource = ({ path }: Clip): string | null => (path ? imageSource(path) : null);
