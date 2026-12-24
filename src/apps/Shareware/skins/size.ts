import { getWorkArea } from '@/common/utils/workArea';
import { LOOK_SIZES, LookId } from './look';

export interface Size {
  width: number;
  height: number;
}
type Place = { x: number; y: number };

/** Taille de la liste et de l'égaliseur. */
export const SIDE_SIZE: Size = { width: 275, height: 204 };

/** Grossissement d'un habillage : le sien, ou moins sur un petit écran. */
export const zoomOf = (look: LookId): number => {
  const { width, height, zoom } = LOOK_SIZES[look];
  const area = getWorkArea();
  return Math.min(zoom, area.width / width, area.height / height);
};

export const sizeOf = (look: LookId): Size => {
  const zoom = zoomOf(look);
  return { width: Math.round(LOOK_SIZES[look].width * zoom), height: Math.round(LOOK_SIZES[look].height * zoom) };
};

/** Où se collent `count` fenêtres : côte à côte sous le lecteur, ou l'une sur l'autre à sa droite s'il est haut. */
export const sidePlaces = (main: Place & Size, count: number, area: Size): Place[] => {
  const isBelow = main.y + main.height + SIDE_SIZE.height <= area.height;
  return Array.from({ length: count }, (_, rank) => {
    const across = isBelow && main.x + count * SIDE_SIZE.width <= area.width;
    const place = isBelow
      ? { x: main.x + (across ? rank * SIDE_SIZE.width : 0), y: main.y + main.height + (across ? 0 : rank * SIDE_SIZE.height) }
      : { x: main.x + main.width, y: main.y + rank * SIDE_SIZE.height };
    // Sur un petit écran, elles passent par-dessus plutôt que de sortir.
    return { x: Math.max(0, Math.min(place.x, area.width - SIDE_SIZE.width)), y: Math.max(0, Math.min(place.y, area.height - SIDE_SIZE.height)) };
  });
};

/** Le lecteur et ses `count` fenêtres, au milieu de l'écran. */
export const middle = (size: Size, count: number, area: Size): Place => {
  const isBelow = size.height + SIDE_SIZE.height <= area.height;
  const width = count > 0 && !isBelow ? size.width + SIDE_SIZE.width : Math.max(size.width, count * SIDE_SIZE.width);
  const height = count > 0 && isBelow ? size.height + SIDE_SIZE.height : size.height;
  return { x: Math.max(0, Math.round((area.width - width) / 2)), y: Math.max(0, Math.round((area.height - height) / 2)) };
};
