import Bliss from '@/assets/xp-wallpaper.jpg';
import Dusk from '@/assets/wallpapers/dusk.svg';
import Lagoon from '@/assets/wallpapers/lagoon.svg';
import Night from '@/assets/wallpapers/night.svg';
import Ribbons from '@/assets/wallpapers/ribbons.svg';
import Tiles from '@/assets/wallpapers/tiles.svg';
import { useFsStore } from './fs';

/** Papiers peints fournis avec Windows ; leur nom est dans le catalogue `Display`. */
export const WALLPAPERS: { id: string; image: string }[] = [
  { id: 'bliss', image: Bliss },
  { id: 'dusk', image: Dusk },
  { id: 'lagoon', image: Lagoon },
  { id: 'night', image: Night },
  { id: 'ribbons', image: Ribbons },
  { id: 'tiles', image: Tiles },
];

/** Image fournie avec le site, par son nom (contenu `builtin:<nom>` d’un fichier). */
export const builtInImage = (id: string): string | null => WALLPAPERS.find((wallpaper) => wallpaper.id === id)?.image ?? null;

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
