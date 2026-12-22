import Bliss from '@/assets/xp-wallpaper.jpg';
import { useFsStore } from './fs';

const FILES = Object.fromEntries(
  Object.entries(import.meta.glob<string>('/src/assets/wallpapers/*.{jpg,png}', { eager: true, query: '?url', import: 'default' })).map(
    ([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url],
  ),
);

/** « Mes images » les range avec les photos : ils ne sont pas dans la liste de l'onglet Bureau. */
const SAMPLE_PICTURES = ['blue-hills', 'sunset', 'water-lilies', 'winter'];

/** Papiers peints fournis avec Windows ; leur nom est dans le catalogue `Display`. Les petits motifs (PNG) se posent en mosaïque. */
export const WALLPAPERS: { id: string; image: string }[] = [
  { id: 'bliss', image: Bliss },
  ...Object.entries(FILES)
    .filter(([id]) => !SAMPLE_PICTURES.includes(id))
    .map(([id, image]) => ({ id, image })),
];

/** Dessins des premières versions du site, encore cités par les disques et les réglages enregistrés. */
const FORMER_IMAGES: Record<string, string> = {
  dusk: 'sunset',
  lagoon: 'azul',
  night: 'red-moon-desert',
  ribbons: 'crystal',
  tiles: 'greenstone',
};

/** Nom actuel d'un papier peint enregistré. */
export const currentWallpaper = (wallpaper: string | null): string | null => (wallpaper && FORMER_IMAGES[wallpaper]) || wallpaper;

/** Les petits motifs se répètent, les photos s'étirent. */
export const isTile = (id: string): boolean => FILES[id]?.endsWith('.png') || FILES[id]?.startsWith('data:image/png') || false;

/** Image fournie avec le site, par son nom (contenu `builtin:<nom>` d’un fichier). */
export const builtInImage = (id: string): string | null => (id === 'bliss' ? Bliss : (FILES[FORMER_IMAGES[id] ?? id] ?? null));

/** Adresse de l'image d'un fichier du disque ; `null` si le fichier n'en est pas une. */
export const imageSource = (path: string): string | null => {
  const image = useFsStore.getState().readImage(path);
  return image?.startsWith('builtin:') ? builtInImage(image.slice('builtin:'.length)) : image;
};

/**
 * Image d'un papier peint : l'un des précédents, ou un fichier image du disque
 * (« Définir comme papier peint »). `null` s'il n'y en a pas, ou plus.
 */
export const wallpaperImage = (wallpaper: string | null): string | null => {
  if (wallpaper === null) return null;
  return builtInImage(wallpaper) ?? (/^[a-z]:/i.test(wallpaper) ? imageSource(wallpaper) : null);
};
