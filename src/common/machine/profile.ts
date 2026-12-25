/** Une machine entretenue, ou une tour fatiguée dont personne n'a jamais ouvert le capot. */
export type MachineProfile = 'own' | 'worn';

interface Wear {
  /** Un disque fatigué met plus longtemps au même travail... */
  slowness: number;
  /** ...en relisant ce qu'il a mal lu. */
  rereads: number;
  /** Niveaux relatifs du ventilateur, du plateau et de la tête. */
  fan: number;
  platter: number;
  head: number;
  /** Le roulement du ventilateur a du jeu : niveau du cliquetis. */
  rattle: number;
  /** Entre deux claquements de la tête, en secondes ; `null` : jamais. */
  clunks: [least: number, most: number] | null;
}

export const WEAR: Record<MachineProfile, Wear> = {
  own: { slowness: 1, rereads: 0, fan: 1, platter: 1, head: 1, rattle: 0, clunks: null },
  worn: { slowness: 1.8, rereads: 0.22, fan: 1.9, platter: 2.2, head: 1.6, rattle: 1, clunks: [14, 55] },
};
