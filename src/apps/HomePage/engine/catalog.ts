/** Ajouts, améliorations et compétences du jeu. Des nombres seulement : les noms sont dans `texts`. */

/** Ce que l'on pose sur sa page, du moins cher au plus fou ; `rate` en visites par seconde. */
export const ADDS = [
  { id: 'star', price: 15, rate: 0.2 },
  { id: 'guestbook', price: 100, rate: 1.2 },
  { id: 'construction', price: 1_000, rate: 8 },
  { id: 'midi', price: 11_000, rate: 48 },
  { id: 'snow', price: 130_000, rate: 290 },
  { id: 'glitter', price: 1.6e6, rate: 1_700 },
  { id: 'poll', price: 21e6, rate: 10_000 },
  { id: 'banners', price: 300e6, rate: 62e3 },
  { id: 'ring', price: 4.5e9, rate: 390e3 },
  { id: 'keywords', price: 75e9, rate: 2.5e6 },
  { id: 'forum', price: 1.3e12, rate: 16e6 },
  { id: 'lab', price: 24e12, rate: 100e6 },
  { id: 'frontpage', price: 460e12, rate: 650e6 },
  { id: 'garage', price: 9e15, rate: 4.2e9 },
  { id: 'cable', price: 190e15, rate: 27e9 },
  { id: 'satellite', price: 4e18, rate: 175e9 },
  { id: 'y2k', price: 90e18, rate: 1.15e12 },
  { id: 'internet2', price: 2.1e21, rate: 7.5e12 },
] as const;
export type AddId = (typeof ADDS)[number]['id'];

/** Prix d'un exemplaire de plus : 15 % plus cher que le précédent. */
export const GROWTH = 1.15;

/** Nombre d'exemplaires qui ouvre chaque palier, et prix du palier (fois celui de l'ajout). Un palier double l'ajout. */
export const TIERS = [
  [1, 10], [5, 50], [25, 500], [50, 5e4], [100, 5e6], [150, 5e8], [200, 5e10], [250, 5e13], [300, 5e16], [350, 5e19], [400, 5e22], [450, 5e25], [500, 5e28],
] as const;

export type UpgradeKind =
  /** Double un ajout. */
  | { type: 'tier'; add: AddId; tier: number }
  /** Double la valeur d'un clic. */
  | { type: 'click' }
  /** Chaque clic rapporte en plus 1 % des visites par seconde. */
  | { type: 'share' }
  /** Production entière, en plus : 0,05 pour 5 %. */
  | { type: 'global'; bonus: number }
  /** La réputation compte davantage. */
  | { type: 'moderator'; factor: number }
  /** Le premier gagne 2 % par exemplaire du second, le second 0,2 % par exemplaire du premier. */
  | { type: 'pair'; adds: [AddId, AddId] }
  /** Pop-ups plus fréquents, ou effets plus longs. */
  | { type: 'popups'; what: 'often' | 'long' }
  /** Clics automatiques par seconde, page ouverte. */
  | { type: 'auto'; clicks: number };

export type Upgrade = { id: string; price: number; needs: Needs } & UpgradeKind;

/** Ce qu'il faut avoir atteint pour que l'amélioration soit proposée. */
export interface Needs {
  adds?: Partial<Record<AddId, number>>;
  /** Visites de cette version de la page. */
  visits?: number;
  /** Visites faites à la main. */
  handMade?: number;
  /** Réputation, 1 pour 100 %. */
  reputation?: number;
  /** Pop-ups cliqués. */
  popups?: number;
}

const tiers: Upgrade[] = ADDS.flatMap(({ id, price }) =>
  TIERS.map(([count, factor], tier): Upgrade => ({ id: `${id}-${tier}`, price: price * factor, needs: { adds: { [id]: count } }, type: 'tier', add: id, tier }))
);

const clicks: Upgrade[] = [
  { id: 'ball', price: 100, needs: { handMade: 20 }, type: 'click' },
  { id: 'pad', price: 600, needs: { handMade: 100 }, type: 'click' },
  { id: 'driver', price: 9_000, needs: { handMade: 1_000 }, type: 'click' },
  ...([['wheel', 6e4, 5e3], ['optic', 6e6, 5e5], ['five', 6e8, 5e7], ['laser', 6e10, 5e9], ['wireless', 6e12, 5e11], ['titanium', 6e14, 5e13], ['double', 6e17, 5e16], ['finger', 6e20, 5e19], ['mind', 6e23, 5e22]] as const).map(
    ([id, price, handMade]): Upgrade => ({ id, price, needs: { handMade }, type: 'share' })
  ),
  { id: 'book', price: 2_500, needs: { handMade: 300 }, type: 'auto', clicks: 1 },
  { id: 'brother', price: 4e6, needs: { handMade: 2e5 }, type: 'auto', clicks: 2 },
  { id: 'script', price: 9e10, needs: { handMade: 1e9 }, type: 'auto', clicks: 5 },
];

/** Se faire connaître : de plus en plus cher, pour toute la page. */
const REACH = [
  ['directory', 0.05], ['netscape', 0.05], ['resolution', 0.05], ['signature', 0.05], ['chain', 0.1], ['blinking', 0.05], ['sticker', 0.05], ['blackboard', 0.1],
  ['title', 0.05], ['frames', 0.05], ['applet', 0.1], ['favicon', 0.05], ['sitemap', 0.05], ['rss', 0.1], ['cdrom', 0.1], ['minitel', 0.1], ['radio', 0.1],
  ['burned', 0.1], ['tshirt', 0.1], ['newspaper', 0.15], ['tv', 0.15], ['translation', 0.15], ['parliament', 0.15], ['moon', 0.2], ['aliens', 0.25],
] as const;
const reach: Upgrade[] = REACH.map(([id, bonus], index): Upgrade => {
  const price = 5_000 * 9 ** index;
  return { id, price, needs: { visits: price / 4 }, type: 'global', bonus };
});

const MODERATORS = [['julien', 0.1], ['sophie', 0.125], ['root66', 0.15], ['darkluc', 0.175], ['kevin', 0.2], ['josette', 0.2], ['teacher', 0.2], ['mayor', 0.15], ['robot', 0.125]] as const;
const moderators: Upgrade[] = MODERATORS.map(
  ([id, factor], index): Upgrade => ({ id: `mod-${id}`, price: 9e4 * 60 ** index, needs: { reputation: 0.4 * (index + 1) }, type: 'moderator', factor })
);

const PAIRS: [id: string, first: AddId, second: AddId][] = [
  ['melting', 'star', 'snow'], ['dedication', 'guestbook', 'midi'], ['roadworks', 'construction', 'garage'], ['ballot', 'poll', 'forum'],
  ['exchange', 'banners', 'ring'], ['rainbow', 'glitter', 'lab'], ['indexed', 'keywords', 'frontpage'], ['relay', 'cable', 'satellite'], ['return', 'y2k', 'internet2'],
];
const priceOf = (id: AddId): number => ADDS.find((entry) => entry.id === id)!.price;
const pairs: Upgrade[] = PAIRS.map(([id, first, second]): Upgrade => ({
  id: `pair-${id}`,
  price: Math.max(priceOf(first), priceOf(second)) * 200,
  needs: { adds: { [first]: 15, [second]: 15 } },
  type: 'pair',
  adds: [first, second],
}));

const popups: Upgrade[] = [
  { id: 'yes', price: 77_777, needs: { popups: 7 }, type: 'popups', what: 'often' },
  { id: 'newsletter', price: 7_777_777, needs: { popups: 17 }, type: 'popups', what: 'long' },
  { id: 'always', price: 777_777_777, needs: { popups: 27 }, type: 'popups', what: 'often' },
  { id: 'casino', price: 77_777_777_777, needs: { popups: 77 }, type: 'popups', what: 'long' },
];

export const UPGRADES: readonly Upgrade[] = [...tiers, ...clicks, ...reach, ...moderators, ...pairs, ...popups].sort((one, other) => one.price - other.price);
export const UPGRADE_BY_ID: ReadonlyMap<string, Upgrade> = new Map(UPGRADES.map((upgrade) => [upgrade.id, upgrade]));

/** Compétences achetées avec l'expérience ; elles restent d'un site à l'autre. */
export const SKILLS = [
  /** Chaque nouvelle page commence garnie. */
  { id: 'template', price: 1 },
  /** Page fermée : la moitié des visites au lieu d'un quart. */
  { id: 'unlimited', price: 3 },
  /** Les coups de pouce de Windows durent deux fois plus longtemps. */
  { id: 'maintenance', price: 5 },
  /** Un pop-up tout de suite après chaque reconstruction, et un tiers d'attente en moins. */
  { id: 'loophole', price: 9 },
  /** Page fermée : toutes les visites. */
  { id: 'broadband', price: 16 },
  /** +25 % sur tout. */
  { id: 'css', price: 30 },
  /** Améliorations un tiers moins chères. */
  { id: 'opensource', price: 60 },
  /** Effets des pop-ups 50 % plus longs. */
  { id: 'patience', price: 120 },
  /** +50 % sur tout. */
  { id: 'community', price: 250 },
  /** Les ajouts coûtent 10 % de moins. */
  { id: 'hosting', price: 500 },
  /** Double tout. */
  { id: 'guru', price: 1_500 },
  /** Double tout, encore. */
  { id: 'legend', price: 10_000 },
] as const;
export type SkillId = (typeof SKILLS)[number]['id'];

/** Apparences de la page, ouvertes par le nombre de reconstructions. */
export const LOOKS = ['personal', 'flash', 'blog', 'web2', 'bare'] as const;
export type Look = (typeof LOOKS)[number];
