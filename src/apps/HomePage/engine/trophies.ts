/** Trophées : chacun augmente la réputation de la page. */
import { ADDS } from './catalog';
import { countOf, Game, World } from './game';

/** Seuils ; l'identifiant du trophée est `<genre>-<rang>`. */
export const THRESHOLDS = {
  visits: [10, 100, 1e3, 4_145, 1e4, 1e5, 1e6, 1e8, 1e9, 6.5e9, 1e12, 1e15, 1e18, 1e21, 1e24, 1e27, 1e30, 1e36, 1e42, 1e50],
  rate: [1, 100, 1e4, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21, 1e24, 1e30],
  hand: [100, 1e4, 1e6, 1e9, 1e12, 1e18],
  clicks: [50, 500, 5_000, 20_000],
  tips: [1, 10, 25, 50, 100, 150],
  popups: [1, 7, 27, 77, 777],
  fooled: [1, 7],
  rebuilds: [1, 2, 4, 10],
} as const;

/** Exemplaires d'un même ajout. */
export const COLLECTIONS = [50, 100, 200, 300] as const;

/** Donnés par un geste, pas par un nombre. */
export const DEEDS = [
  'title', 'vote', 'keywords', 'shark', 'mirror', 'music', 'random', 'link', 'homepage', 'cheat', 'late',
  'season-christmas', 'season-newyear', 'season-valentine', 'season-april', 'season-music', 'season-halloween', 'season-y2k',
] as const;
export type Deed = (typeof DEEDS)[number];

/** Trophées mérités par les nombres de la partie ; `rate` est la production habituelle. */
export const earnedTrophies = (game: Game, world: World, rate: number): string[] => {
  const values: Record<keyof typeof THRESHOLDS, number> = {
    visits: game.allTime, rate, hand: game.handMade, clicks: game.clicks, tips: world.tips, popups: game.popups, fooled: game.fooled, rebuilds: game.rebuilds,
  };
  return [
    ...Object.entries(THRESHOLDS).flatMap(([kind, steps]) => steps.flatMap((step, rank) => (values[kind as keyof typeof values] >= step ? [`${kind}-${rank}`] : []))),
    ...ADDS.flatMap(({ id }) => COLLECTIONS.flatMap((count, rank) => (countOf(game, id) >= count ? [`${id}-${rank}`] : []))),
  ];
};

export const ALL_TROPHIES: readonly string[] = [
  ...Object.entries(THRESHOLDS).flatMap(([kind, steps]) => steps.map((_, rank) => `${kind}-${rank}`)),
  ...ADDS.flatMap(({ id }) => COLLECTIONS.map((_, rank) => `${id}-${rank}`)),
  ...DEEDS,
];

/** Ajoute les trophées nouveaux ; rend la même partie s'il n'y en a pas. */
export const award = (game: Game, ids: readonly string[]): { game: Game; news: string[] } => {
  const news = ids.filter((id) => !game.trophies.includes(id));
  return news.length === 0 ? { game, news } : { game: { ...game, trophies: [...game.trophies, ...news] }, news };
};
