/** Où l'on est, et ce que ça change pour ce qui tombe. */
const drawings = import.meta.glob<string>('./places/*.svg', { eager: true, query: '?url', import: 'default' });

/** Une fenêtre qui tombe de haut en bas de l'écran met un peu plus d'une demi-seconde, sur Terre. */
const EARTH = 1500;

export const PLACES = [
  { id: 'station', gravity: 0 },
  { id: 'moon', gravity: 0.17 },
  { id: 'earth', gravity: 1 },
  { id: 'jupiter', gravity: 2.53 },
  { id: 'ceiling', gravity: -1 },
] as const;
export type PlaceId = (typeof PLACES)[number]['id'];

export const drawingOf = (id: PlaceId): string => drawings[`./places/${id}.svg`];
export const pullOf = (gravity: number): number => gravity * EARTH;
