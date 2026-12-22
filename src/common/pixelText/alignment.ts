/** Décalages qui remettent un texte sur la grille de l'écran. */
export interface Alignment {
  /** Pour tout le texte. */
  shift: number;
  /** En plus, pour sa première ligne : deux lignes centrées n'ont pas toujours la même fraction. */
  indent: number;
}

/** En deçà, l'écart vient des arrondis du navigateur (1/64 de pixel) et ne se voit pas. */
const TOLERANCE = 0.03;

/** Distance au pixel le plus proche ; à mi-chemin, vers la gauche, comme Windows. */
const toGrid = (x: number, ratio: number): number => (Math.ceil(x * ratio - 0.5) - x * ratio) / ratio;

const isOnGrid = (x: number, ratio: number): boolean => Math.abs(toGrid(x, ratio)) <= TOLERANCE;

/**
 * @param lines bord gauche de chaque ligne, sans décalage
 * @param isCentered les lignes sont centrées : chacune a sa propre fraction
 * @param ratio pixels de l'écran par pixel de la page
 */
export const align = (lines: number[], isCentered: boolean, ratio: number): Alignment => {
  const shiftFor = (x: number): number => (isOnGrid(x, ratio) ? 0 : toGrid(x, ratio));
  if (lines.length === 0) return { shift: 0, indent: 0 };
  if (!isCentered || lines.length === 1) return { shift: shiftFor(lines[0]), indent: 0 };

  // La première ligne se rattrape seule ; le décalage commun sert au plus grand nombre des autres.
  const others = lines.slice(1);
  const score = (shift: number): number => others.filter((x) => isOnGrid(x + shift, ratio)).length;
  const shift = others.map(shiftFor).reduce((best, next) => (score(next) > score(best) ? next : best));
  // Un retrait élargit la ligne : centrée, elle ne se déplace que de sa moitié.
  return { shift, indent: 2 * shiftFor(lines[0] + shift) };
};
