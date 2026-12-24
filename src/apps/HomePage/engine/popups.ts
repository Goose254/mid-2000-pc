/** Fenêtres publicitaires intempestives : la chance du jeu. */
import { AddId, ADDS, UPGRADE_BY_ID } from './catalog';
import { countOf, Effect, gain, Game, hasSkill, Rates } from './game';

export const POPUP_KINDS = ['million', 'frontpage', 'buzz', 'duck', 'chain', 'storm', 'alert'] as const;
export type PopupKind = (typeof POPUP_KINDS)[number];

const WEIGHTS: Record<PopupKind, number> = { million: 30, frontpage: 28, buzz: 14, duck: 8, chain: 7, storm: 4, alert: 9 };
/** Attente entre deux annonces, en secondes. */
const WAIT = [120, 300];
/** Sans réponse, l'annonce se referme. */
export const POPUP_LIFE = 18;
/** Annonces d'une tempête, et l'écart entre deux, en secondes. */
export const STORM = { count: 16, gap: 0.45 };
/** Fermer une annonce en ouvre une autre, jusqu'à ce que la chaîne casse. */
const CHAIN_BREAK = 0.12;

const popupUpgrades = (game: Game, what: 'often' | 'long'): number =>
  game.upgrades.filter((id) => {
    const upgrade = UPGRADE_BY_ID.get(id);
    return upgrade?.type === 'popups' && upgrade.what === what;
  }).length;

/** Secondes avant la prochaine annonce ; `random` entre 0 et 1. */
export const nextWait = (game: Game, random: number): number =>
  (WAIT[0] + (WAIT[1] - WAIT[0]) * random) * 0.6 ** popupUpgrades(game, 'often') * (hasSkill(game, 'loophole') ? 2 / 3 : 1);

const lengthOf = (game: Game, seconds: number): number => seconds * 1.5 ** popupUpgrades(game, 'long') * (hasSkill(game, 'patience') ? 1.5 : 1);

/** Ajouts assez nombreux pour faire parler d'eux. */
const buzzable = (game: Game): AddId[] => ADDS.flatMap(({ id }) => (countOf(game, id) >= 10 ? [id] : []));

/** Annonce suivante. La toute première est la plus célèbre. */
export const drawPopup = (game: Game, random: number): PopupKind => {
  if (game.popups === 0) return 'million';
  const kinds = POPUP_KINDS.filter((kind) => (kind === 'buzz' ? buzzable(game).length > 0 : kind === 'alert' || kind === 'storm' ? game.popups >= 4 : true));
  let left = random * kinds.reduce((total, kind) => total + WEIGHTS[kind], 0);
  return kinds.find((kind) => (left -= WEIGHTS[kind]) < 0) ?? 'million';
};

/** Ce que l'annonce a fait, pour le dire. */
export interface Outcome {
  game: Game;
  visits?: number;
  effect?: Effect;
}

const withEffect = (game: Game, now: number, seconds: number, effect: Omit<Effect, 'from' | 'until'>): Outcome => {
  const running: Effect = { ...effect, from: now, until: now + lengthOf(game, seconds) * 1000 };
  // Le même effet repart pour un tour au lieu de se multiplier par lui-même.
  const others = game.effects.filter(({ type, add }) => type !== effect.type || add !== effect.add);
  return { game: { ...game, effects: [...others, running] }, effect: running };
};
const withVisits = (game: Game, visits: number): Outcome => ({ game: gain(game, Math.round(visits)), visits: Math.round(visits) });

/** Visites d'un maillon de la chaîne : 7, 77, 777... à la mesure de la page. */
export const chainVisits = (rates: Rates, link: number): number => {
  const digits = Math.max(1, Math.floor(Math.log10(Math.max(1, rates.usual * 6)))) + link;
  return Math.round((7 * (10 ** digits - 1)) / 9);
};
export const continuesChain = (rates: Rates, link: number, random: number): boolean => random > CHAIN_BREAK && chainVisits(rates, link + 1) < Math.max(5_000, rates.usual * 3600);

/** Un clic sur l'annonce. `alert` : on a cru à la fausse alerte. */
export const answerPopup = (before: Game, kind: PopupKind, rates: Rates, now: number, random: number, link = 0): Outcome => {
  const game = { ...before, popups: before.popups + 1 };
  switch (kind) {
    case 'million':
      return withVisits(game, Math.min(game.points * 0.15, rates.usual * 900) + 13);
    case 'frontpage':
      return withEffect(game, now, 77, { type: 'rush', factor: 7 });
    case 'duck':
      return withEffect(game, now, 13, { type: 'clicks', factor: 77 });
    case 'buzz': {
      const candidates = buzzable(game);
      const add = candidates[Math.floor(random * candidates.length)] ?? 'star';
      return withEffect(game, now, 30, { type: 'buzz', add, factor: 1 + countOf(game, add) / 10 });
    }
    case 'chain':
      return withVisits(game, chainVisits(rates, link));
    case 'storm':
      return withVisits(game, Math.max(7, rates.usual * 60));
    case 'alert':
      return withEffect({ ...game, fooled: game.fooled + 1 }, now, 66, { type: 'slow', factor: 0.5 });
  }
};

/** Fausse alerte refermée sans la croire. */
export const seeThroughAlert = (game: Game, rates: Rates): Outcome => withVisits({ ...game, popups: game.popups + 1 }, Math.max(7, rates.usual * 90));
