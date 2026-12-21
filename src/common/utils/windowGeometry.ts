/**
 * Géométrie des fenêtres : calculs purs, sans store ni DOM.
 */

/** Bord ou coin par lequel on redimensionne une fenêtre. */
export type ResizePole = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

export interface WindowGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Plus petite taille qu'un redimensionnement à la souris peut donner à une
 * fenêtre : la barre de titre (30 px) et la bordure basse (4 px) en hauteur,
 * l'icône, un bout de titre et les trois boutons en largeur. En dessous, la
 * fenêtre ne pourrait plus être ni déplacée ni fermée.
 */
export const MIN_WINDOW_SIZE = { width: 123, height: 34 } as const;

/**
 * Géométrie d'une fenêtre pendant un redimensionnement.
 *
 * `start` est la géométrie au début du geste, `dx` / `dy` le déplacement de la
 * souris depuis ce début. La taille est bornée par `minSize` ; le bord opposé
 * à celui que l'on tire ne bouge jamais, même quand la borne est atteinte
 * (tirer le bord gauche vers la droite ne fait pas glisser la fenêtre).
 */
export const resizeGeometry = (
  start: WindowGeometry,
  pole: ResizePole,
  dx: number,
  dy: number,
  minSize: { width: number; height: number } = MIN_WINDOW_SIZE
): WindowGeometry => {
  const fromWest = pole.includes('w');
  const fromEast = pole.includes('e');
  const fromNorth = pole.includes('n');
  const fromSouth = pole.includes('s');

  const width = Math.max(minSize.width, start.width + (fromEast ? dx : fromWest ? -dx : 0));
  const height = Math.max(minSize.height, start.height + (fromSouth ? dy : fromNorth ? -dy : 0));

  return {
    x: fromWest ? start.x + start.width - width : start.x,
    y: fromNorth ? start.y + start.height - height : start.y,
    width,
    height,
  };
};

/** Hauteur de la barre de titre : elle doit toujours rester accessible. */
export const TITLE_BAR_HEIGHT = 30;
/** Largeur minimale de barre de titre qui reste visible au bord de l'écran. */
export const MIN_VISIBLE_WIDTH = 100;

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Borne la position d'une fenêtre pour que sa barre de titre reste saisissable :
 * jamais au-dessus de l'écran ni sous la barre des tâches, et toujours un bout
 * visible à gauche comme à droite (déborder reste permis, comme sous XP).
 */
export const clampWindowPosition = (
  position: { x: number; y: number },
  size: { width: number; height: number },
  area: { width: number; height: number }
): { x: number; y: number } => {
  const visible = Math.min(MIN_VISIBLE_WIDTH, size.width);
  return {
    x: clamp(position.x, visible - size.width, Math.max(0, area.width - visible)),
    y: clamp(position.y, 0, Math.max(0, area.height - TITLE_BAR_HEIGHT)),
  };
};

/**
 * Géométrie d'ouverture d'une fenêtre : entière dans la zone de travail quand
 * elle y tient. Une fenêtre redimensionnable plus grande que l'écran est
 * réduite ; une fenêtre de taille fixe garde sa taille.
 */
export const fitWindow = (
  geometry: WindowGeometry,
  area: { width: number; height: number },
  fixedSize = false
): WindowGeometry => {
  const width = fixedSize ? geometry.width : Math.min(geometry.width, area.width);
  const height = fixedSize ? geometry.height : Math.min(geometry.height, area.height);
  return {
    x: clamp(geometry.x, 0, Math.max(0, area.width - width)),
    y: clamp(geometry.y, 0, Math.max(0, area.height - height)),
    width,
    height,
  };
};
