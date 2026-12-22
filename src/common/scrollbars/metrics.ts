/** Largeur d'un ascenseur, de ses flèches et de son plus petit curseur. */
export const SCROLLBAR_SIZE = 17;

export interface Thumb {
  /** Longueur du curseur ; 0 quand il n'y a pas la place ou rien à faire défiler. */
  size: number;
  /** Distance entre le haut de la piste et le curseur. */
  offset: number;
}

/**
 * Curseur d'un ascenseur de `length` pixels, flèches comprises, pour un contenu
 * qui dépasse de `range` pixels et dont `scroll` sont déjà passés.
 */
export const thumbOf = (length: number, range: number, scroll: number): Thumb => {
  const track = length - 2 * SCROLLBAR_SIZE;
  if (range <= 0 || track < SCROLLBAR_SIZE) return { size: 0, offset: 0 };
  const size = Math.max(SCROLLBAR_SIZE, Math.round((track * length) / (length + range)));
  return { size, offset: Math.round((track - size) * Math.max(0, Math.min(1, scroll / range))) };
};

/** Défilement qui correspond au curseur déplacé à `offset`. */
export const scrollAt = (length: number, range: number, offset: number): number => {
  const { size } = thumbOf(length, range, 0);
  const free = length - 2 * SCROLLBAR_SIZE - size;
  return free <= 0 ? 0 : range * Math.max(0, Math.min(1, offset / free));
};
