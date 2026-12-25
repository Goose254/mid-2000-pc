/**
 * Le téléphone posé à côté des enceintes. Il parle au réseau GSM par paquets,
 * 217 fois par seconde, et l'amplificateur les entend : « tac-tac-tac, tac-tac-tac,
 * bzzz », une seconde ou deux avant qu'un message arrive.
 */

/** Durée d'une trame GSM, et de la part où le téléphone émet. */
export const FRAME = 0.004615;
export const PULSE = 0.000577;

export interface CrackleBurst {
  /** Instant du départ, en secondes. */
  at: number;
  /** Nombre de trames émises à la suite. */
  frames: number;
  level: number;
}

export interface Crackle {
  bursts: CrackleBurst[];
  length: number;
}

/** Compose des parasites, jamais tout à fait les mêmes, d'une à deux secondes. */
export const composeCrackle = (random: () => number = Math.random): Crackle => {
  const bursts: CrackleBurst[] = [];
  const groups = 2 + Math.floor(random() * 2);
  const beat = 0.068 + 0.014 * random();
  let at = 0;
  for (let group = 0; group < groups; group += 1) {
    for (let tac = 0; tac < 3; tac += 1) bursts.push({ at: at + tac * beat, frames: 4, level: 0.75 + 0.25 * random() });
    at += 3 * beat + 0.1 + 0.03 * random();
  }
  const frames = Math.round((0.32 + 0.35 * random()) / FRAME);
  bursts.push({ at, frames, level: 0.8 });
  return { bursts, length: at + frames * FRAME };
};

const CHANCE = 0.35;
/** Autant de messages de suite sans parasites, et le suivant en aura. */
const PATIENCE = 3;

/** Décide quels messages le téléphone annonce : certains, jamais deux de suite. */
export class PhoneNearby {
  private silent = 1;

  constructor(private readonly random: () => number = Math.random) {}

  announces(): boolean {
    const isAnnounced = this.silent > 0 && (this.silent >= PATIENCE || this.random() < CHANCE);
    this.silent = isAnnounced ? 0 : this.silent + 1;
    return isAnnounced;
  }
}

/** Entre la fin des parasites et le message, en secondes. */
const LEAD = 0.15;

/** Attente avant de lancer les parasites d'un message qui arrive dans `delay` ms ; `null` s'il arrive trop tôt. Le message, lui, n'attend rien. */
export const crackleWait = ({ length }: Crackle, delay: number): number | null => {
  const wait = delay - (length + LEAD) * 1000;
  return wait >= 0 ? wait : null;
};
