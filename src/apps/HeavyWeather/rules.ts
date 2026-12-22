/** Navires à secourir : ce qu'il faut toucher, combien de fois, et en combien de secondes. */
export type RescueGoal = 'bumper' | 'jetty' | 'stairs' | 'flag' | 'drum' | 'spin';

export interface Rescue {
  id: 'trawler' | 'sloop' | 'ferry' | 'schooner' | 'cargo' | 'tug';
  goal: RescueGoal;
  count: number;
  seconds: number;
}

export const RESCUES: Rescue[] = [
  { id: 'trawler', goal: 'bumper', count: 12, seconds: 60 },
  { id: 'sloop', goal: 'jetty', count: 2, seconds: 60 },
  { id: 'schooner', goal: 'flag', count: 3, seconds: 70 },
  { id: 'cargo', goal: 'drum', count: 3, seconds: 70 },
  { id: 'tug', goal: 'spin', count: 20, seconds: 60 },
  { id: 'ferry', goal: 'stairs', count: 3, seconds: 80 },
];

export const BALLS_PER_PLAYER = 3;
export const MAX_PLAYERS = 4;
export const MAX_WIND = 12;
export const MAX_BONUS_FACTOR = 5;
/** Le vent ne pousse la bille qu'à partir de cette force. */
export const GUST_WIND = 6;

export interface Player {
  score: number;
  /** Bille en cours, de 1 à 3 ; 0 avant la première. */
  ball: number;
  extraBalls: number;
  /** Navires au port, un bit par sauvetage. */
  rescued: number;
  /** Nombre de grandes tempêtes traversées. */
  nights: number;
  /** Force du vent sur l'échelle de Beaufort. */
  wind: number;
  /** Billes prises par le tourbillon. */
  locked: number;
  hasWonWindBall: boolean;
}

export const newPlayer = (): Player => ({ score: 0, ball: 0, extraBalls: 0, rescued: 0, nights: 0, wind: 1, locked: 0, hasWonWindBall: false });

/** Plus il vente, plus les bouées et l'anémomètre rapportent. */
export const windFactor = (wind: number): number => 1 + Math.floor(wind / 3);

export const rescuedCount = ({ rescued }: Player): number => RESCUES.filter((_, index) => rescued & (1 << index)).length;

/** Prochain navire à secourir après `from`, ou -1 quand tous sont au port. */
export const nextRescue = (rescued: number, from: number): number => {
  for (let step = 1; step <= RESCUES.length; step += 1) {
    const index = (from + step) % RESCUES.length;
    if (!(rescued & (1 << index))) return index;
  }
  return -1;
};

/** Joueur suivant à qui il reste une bille, ou -1 : la partie est finie. */
export const nextPlayer = (players: readonly Player[], current: number): number => {
  if (players[current].extraBalls > 0) return current;
  for (let step = 1; step <= players.length; step += 1) {
    const index = (current + step) % players.length;
    if (players[index].ball < BALLS_PER_PLAYER) return index;
  }
  return -1;
};

export interface HighScore {
  name: string;
  score: number;
}

export const HIGH_SCORES = 5;

/** Rang d'un score au tableau, à partir de 0, ou -1. */
export const highScoreRank = (table: readonly HighScore[], score: number): number => {
  if (score <= 0) return -1;
  const rank = table.filter((entry) => entry.score >= score).length;
  return rank < HIGH_SCORES ? rank : -1;
};

export const addHighScore = (table: readonly HighScore[], entry: HighScore): HighScore[] => {
  const rank = highScoreRank(table, entry.score);
  return rank < 0 ? [...table] : [...table.slice(0, rank), entry, ...table.slice(rank)].slice(0, HIGH_SCORES);
};
