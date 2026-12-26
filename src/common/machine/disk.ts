/**
 * La tête du disque dur : quand elle bouge, et de combien. Rien ici ne fait de
 * son. Le grattement est une suite de phrases tirées au hasard (pistes
 * éparpillées, lecture à la file, relecture), séparées par des silences.
 */
import type { MachineProfile } from './profile';
import { WEAR } from './profile';

export interface HeadMove {
  /** Instant du départ, en secondes. */
  at: number;
  /** De 0 (piste voisine) à 1 (tout le plateau). */
  stroke: number;
  /** De 0 à 1. */
  level: number;
}

/** Au-delà, le travail en attente ne s'allonge plus. */
const LONGEST = 9;
/** Densité d'un travail ordinaire. */
const USUAL_EFFORT = 0.75;

interface Phrase {
  left: number;
  gap: number;
  /** Course de chaque mouvement ; `null` : une autre à chaque fois. */
  stroke: number | null;
  level: number;
}

export class DiskHead {
  private cursor = 0;
  private until = 0;
  private phrase: Phrase | null = null;

  constructor(private readonly random: () => number = Math.random) {}

  /** Tant de secondes de travail s'ajoutent à ce qui est déjà en attente. */
  ask(now: number, seconds: number, profile: MachineProfile = 'own'): void {
    const { slowness } = WEAR[profile];
    this.until = Math.min(Math.max(this.until, now) + seconds * slowness, now + LONGEST * slowness);
  }

  isBusy(now: number): boolean {
    return this.until > now;
  }

  /** Oublie tout : la machine vient d'être éteinte, ou n'a pas été écoutée. */
  rest(): void {
    this.until = 0;
    this.phrase = null;
  }

  /** Mouvements à faire entendre jusqu'à `limit`. `effort`, de 0 à 1 : un travail de fond, qui dure autant qu'on le demande. */
  moves(now: number, limit: number, profile: MachineProfile = 'own', effort = 0): HeadMove[] {
    const end = effort > 0 ? limit : Math.min(limit, this.until);
    if (this.cursor < now) {
      this.cursor = now;
      this.phrase = null;
    }
    const moves: HeadMove[] = [];
    while (this.cursor < end) {
      this.phrase ??= this.nextPhrase(profile);
      const { gap, stroke, level } = this.phrase;
      moves.push({ at: this.cursor, stroke: stroke ?? this.random() ** 1.5, level: level * (0.7 + 0.3 * this.random()) });
      this.cursor += gap * (0.7 + 0.6 * this.random());
      this.phrase.left -= 1;
      if (this.phrase.left > 0) continue;
      this.phrase = null;
      this.cursor += this.silence(effort || USUAL_EFFORT);
    }
    return moves;
  }

  private nextPhrase(profile: MachineProfile): Phrase {
    const { slowness, rereads } = WEAR[profile];
    const between = (least: number, most: number) => least + (most - least) * this.random();
    const pace = Math.sqrt(slowness);
    const draw = this.random();
    // La même piste, encore et encore, à un tour de plateau d'intervalle.
    if (draw < rereads) return { left: Math.round(between(3, 9)), gap: 0.067, stroke: between(0.4, 0.8), level: 0.9 };
    if (draw < rereads + 0.25) return { left: Math.round(between(3, 9)), gap: between(0.03, 0.05) * pace, stroke: 0.05, level: 0.4 };
    return { left: Math.round(between(3, 24)), gap: between(0.009, 0.026) * pace, stroke: null, level: between(0.55, 1) };
  }

  /** Silence entre deux phrases : court si le disque est très pris, et parfois bien plus long. */
  private silence(effort: number): number {
    const isBreath = this.random() < 0.07;
    return (0.03 + (1 - effort) * 0.6) * -Math.log(1 - 0.95 * this.random()) + (isBreath ? 0.3 + 0.9 * this.random() : 0);
  }
}

/** Secondes de grattement pour lire un fichier : le trouver, puis le parcourir. */
export const readSeconds = (bytes: number): number => 0.07 + Math.min(1.4, bytes / 2_500_000);

/** Secondes pour ouvrir un programme : chacun a son poids, toujours le même. Déjà en mémoire, il revient presque sans bruit. */
export const programSeconds = (id: string, isCached: boolean): number => {
  let hash = 0;
  for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) % 997;
  return (0.7 + (hash / 997) * 1.5) * (isCached ? 0.15 : 1);
};

/** Attente avant que Windows, que personne ne sollicite, aille voir quelque chose sur le disque. */
export const idleWait = (random: () => number = Math.random): number => 20 + 90 * random();

/** Un petit grattement isolé. */
export const shortBurst = (at: number, seconds: number, profile: MachineProfile = 'own', random: () => number = Math.random): HeadMove[] => {
  const head = new DiskHead(random);
  head.ask(at, seconds, profile);
  return head.moves(at, Infinity, profile);
};
