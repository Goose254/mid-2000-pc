/** Le ventilateur et le plateau du disque : des masses qui tournent, et mettent du temps à changer d'avis. */

export interface Spin {
  /** Vitesses, de 0 (à l'arrêt) à 1. */
  fan: number;
  platter: number;
  /** Chaleur du processeur, de 0 à 1. */
  heat: number;
  /** Secondes de plein régime qui restent : la carte mère n'a pas encore pris la main. */
  kick: number;
}

export const STILL: Spin = { fan: 0, platter: 0, heat: 0, kick: 0 };
/** Secondes de plein régime à la mise en marche. */
export const KICK = 2.6;
/** Régime d'une machine allumée que rien n'occupe. */
const QUIET = 0.5;
export const IDLE: Spin = { fan: QUIET, platter: 1, heat: 0, kick: 0 };

/** Temps (en secondes) que met chaque chose à faire les deux tiers du chemin. */
const DELAYS = { heatUp: 40, coolDown: 55, speedUp: 0.8, slowDown: 2.6, fanStop: 1.3, platterUp: 1.6, platterStop: 3.2 };

const towards = (value: number, target: number, delay: number, seconds: number): number => target + (value - target) * Math.exp(-seconds / delay);

interface Demand {
  isOn: boolean;
  /** Le plateau peut s'arrêter seul (« Arrêt des disques durs »). */
  isPlatterOn?: boolean;
  /** Charge du processeur, de 0 à 1. */
  load: number;
}

/** État `seconds` plus tard. */
export const spinOn = ({ fan, platter, heat, kick }: Spin, { isOn, isPlatterOn = isOn, load }: Demand, seconds: number): Spin => {
  const goal = isOn ? load : 0;
  const nextHeat = towards(heat, goal, goal > heat ? DELAYS.heatUp : DELAYS.coolDown, seconds);
  const speed = !isOn ? 0 : kick > 0 ? 1 : QUIET + (1 - QUIET) * nextHeat;
  return {
    fan: towards(fan, speed, !isOn ? DELAYS.fanStop : speed > fan ? DELAYS.speedUp : DELAYS.slowDown, seconds),
    platter: towards(platter, isPlatterOn ? 1 : 0, isPlatterOn ? DELAYS.platterUp : DELAYS.platterStop, seconds),
    heat: nextHeat,
    kick: isOn ? Math.max(0, kick - seconds) : 0,
  };
};
