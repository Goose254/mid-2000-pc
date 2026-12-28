import type { MediumKind } from '@/common/fs';
import { Light, lightAt } from './light';
import scene from './scene.json';

/** Le bureau entier, le même pour un écran en hauteur, et la tour de près. */
export type View = 'room' | 'tall' | 'tower';
/** Position et taille, en fractions de l'image. */
type Box = [left: number, top: number, width: number, height: number];
export type Spot = 'power' | 'tower' | 'disc' | 'floppy' | 'looseDisc' | 'looseFloppy' | 'note' | 'hers' | 'tube';

const URLS = import.meta.glob<string>('/src/assets/desk/*.{webp,mp4}', { eager: true, query: '?url', import: 'default' });
const files = new Map(Object.entries(URLS).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]));

export const RATIO = scene.ratio as Record<View, number>;
const SPOTS = scene.spots as unknown as Record<View, Partial<Record<Spot, Box>>>;
const PATCHES = scene.patches as unknown as Record<string, Box>;

export const TRAY_OF: Partial<Record<MediumKind, string>> = { audio: 'trayAudio', system: 'traySystem', drivers: 'trayDrivers', cdr: 'trayCdr', cdrw: 'trayCdrw' };
export const TRAYS = Object.values(TRAY_OF);

/** Un écran plus étroit que cela ne montre pas le bureau entier. */
export const TALL = '(max-aspect-ratio: 7/5)';

const percent = (fraction: number): string => `${(fraction * 100).toFixed(3)}%`;
const placed = ([left, top, width, height]: Box): React.CSSProperties => ({ left: percent(left), top: percent(top), width: percent(width), height: percent(height) });

export const placeOf = (view: View, spot: Spot): React.CSSProperties | null => {
  const box = SPOTS[view][spot];
  return box ? placed(box) : null;
};
export const centerOf = (view: View, spot: Spot): string => {
  const [left, top, width, height] = SPOTS[view][spot]!;
  return `${percent(left + width / 2)} ${percent(top + height / 2)}`;
};

/** La photo d'une vue, sous une lumière. */
export const photoOf = (light: Light, view: View): string => files.get(`${light}-${view}.webp`) ?? '';

/** Ce qui change sur la photo : un morceau d'image, posé au même endroit. */
export const patchOf = (light: Light, view: View, name: string): { src: string; style: React.CSSProperties } | null => {
  const key = `${light}-${view}-${name}`;
  const src = files.get(`${key}.webp`);
  return src && PATCHES[key] ? { src, style: placed(PATCHES[key]) } : null;
};

/** `out` recule de l'écran, `in` y retourne. */
export const filmOf = (light: Light, way: 'in' | 'out', isHersHere: boolean): string => files.get(`${light}-${way}${isHersHere ? '-hers' : ''}.mp4`) ?? '';

/** Met la photo en réserve pendant que Windows s'arrête. */
export const preloadDesk = (): void => {
  new Image().src = photoOf(lightAt(new Date()), window.matchMedia(TALL).matches ? 'tall' : 'room');
};
