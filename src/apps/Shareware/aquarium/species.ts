/** Les habitants du bac. Ils arrivent avec les visites de la page perso, toutes versions confondues. */
export type SpeciesId = 'goldfish' | 'neon' | 'clownfish' | 'angelfish' | 'puffer' | 'seahorse' | 'catfish' | 'ray' | 'shark' | 'whale';

export interface Species {
  id: SpeciesId;
  /** Visites qui le font venir. */
  from: number;
  /** Combien ils sont à leur arrivée, combien de plus à chaque puissance de dix, et au plus. */
  count: [first: number, more: number, most: number];
  /** Longueur, pour un bac de 480 de haut. */
  length: [number, number];
  /** Vitesse de croisière, par seconde. */
  speed: number;
  /** Hauteurs où il se tient : 0 en surface, 1 sur le sable. */
  zone: [number, number];
  /** 0 contre la vitre, 1 au fond du bac. */
  depth: [number, number];
  /** `school` : en banc. `sand` : au ras du fond. `drift` : debout, presque sans avancer. `passer` : traverse et s'en va. */
  habit: 'wander' | 'school' | 'sand' | 'drift' | 'passer';
  /** Vient voir la souris. */
  isCurious?: boolean;
}

export const SPECIES: readonly Species[] = [
  { id: 'goldfish', from: 0, count: [3, 0.7, 7], length: [62, 84], speed: 34, zone: [0.15, 0.85], depth: [0, 0.7], habit: 'wander', isCurious: true },
  { id: 'neon', from: 1e3, count: [9, 3, 32], length: [26, 32], speed: 46, zone: [0.2, 0.7], depth: [0.2, 0.9], habit: 'school' },
  { id: 'clownfish', from: 1e5, count: [2, 0.6, 6], length: [50, 62], speed: 38, zone: [0.4, 0.9], depth: [0, 0.6], habit: 'wander', isCurious: true },
  { id: 'angelfish', from: 5e6, count: [2, 0.5, 5], length: [64, 86], speed: 22, zone: [0.15, 0.7], depth: [0.1, 0.8], habit: 'wander' },
  { id: 'puffer', from: 5e8, count: [1, 0.25, 2], length: [66, 74], speed: 24, zone: [0.3, 0.8], depth: [0, 0.4], habit: 'wander', isCurious: true },
  { id: 'seahorse', from: 5e10, count: [2, 0.4, 5], length: [30, 40], speed: 9, zone: [0.45, 0.85], depth: [0.1, 0.8], habit: 'drift' },
  { id: 'catfish', from: 5e12, count: [1, 0, 1], length: [104, 104], speed: 40, zone: [0.35, 0.92], depth: [0, 0.1], habit: 'wander', isCurious: true },
  { id: 'ray', from: 1e15, count: [1, 0.2, 2], length: [150, 170], speed: 30, zone: [0.72, 0.95], depth: [0.3, 0.7], habit: 'sand' },
  { id: 'shark', from: 1e18, count: [1, 0, 1], length: [270, 270], speed: 62, zone: [0.25, 0.6], depth: [0.85, 0.85], habit: 'passer' },
  { id: 'whale', from: 1e24, count: [1, 0, 1], length: [620, 620], speed: 34, zone: [0.3, 0.45], depth: [1, 1], habit: 'passer' },
];

/** Combien de chaque espèce pour tant de visites. */
export const population = (visits: number): { species: Species; count: number }[] =>
  SPECIES.filter(({ from }) => visits >= from).map((species) => {
    const [first, more, most] = species.count;
    const powers = visits === Infinity ? Infinity : Math.log10(Math.max(1, visits) / Math.max(10, species.from));
    return { species, count: more === 0 ? first : Math.min(most, Math.floor(first + more * Math.max(0, powers))) };
  });

/** Le prochain à venir ; aucun quand le bac est complet. */
export const nextSpecies = (visits: number): Species | undefined => SPECIES.find(({ from }) => from > visits);
