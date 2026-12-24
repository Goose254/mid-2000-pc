/** L'état d'une partie et tout ce qui s'en déduit. Rien ici ne touche à l'écran ni à l'horloge. */
import { AddId, ADDS, GROWTH, Look, LOOKS, SKILLS, SkillId, Upgrade, UPGRADE_BY_ID, UPGRADES } from './catalog';

/** Effet passager d'un pop-up ; `until` en millisecondes réelles. */
export interface Effect {
  /** `rush` : toute la production. `clicks` : les clics. `buzz` : un seul ajout. `slow` : la mauvaise surprise. */
  type: 'rush' | 'clicks' | 'buzz' | 'slow';
  factor: number;
  from: number;
  until: number;
  add?: AddId;
}

export interface Game {
  /** Titre choisi pour la page ; `null` : « Le site de … ». */
  title: string | null;
  points: number;
  /** Visites de cette version de la page. */
  visits: number;
  /** Visites de toutes les versions. */
  allTime: number;
  handMade: number;
  clicks: number;
  adds: Partial<Record<AddId, number>>;
  upgrades: string[];
  trophies: string[];
  skills: SkillId[];
  /** Expérience déjà touchée ; la part dépensée est la somme des compétences. */
  xp: number;
  rebuilds: number;
  look: Look;
  popups: number;
  /** Fausses alertes acceptées. */
  fooled: number;
  effects: Effect[];
  /** Astuces déjà publiées sur la page. */
  published: number;
  /** Amis déjà venus voir cette version de la page. */
  invited: string[];
  /** Le compteur a été retouché au Bloc-notes. */
  hasCheated: boolean;
  createdAt: number;
  savedAt: number;
}

export const newGame = (now: number): Game => ({
  title: null,
  points: 0,
  visits: 0,
  allTime: 0,
  handMade: 0,
  clicks: 0,
  adds: {},
  upgrades: [],
  trophies: [],
  skills: [],
  xp: 0,
  rebuilds: 0,
  look: 'personal',
  popups: 0,
  fooled: 0,
  effects: [],
  published: 0,
  invited: [],
  hasCheated: false,
  createdAt: now,
  savedAt: now,
});

/** Ce qui vient de Windows et pas du jeu. */
export interface World {
  /** Astuces de l'inventaire déjà essayées. */
  tips: number;
  /** Coups de pouce en cours : 0,5 pour +50 %. */
  boosts: number;
  /** Une fête est affichée au calendrier de Windows. */
  isSeason: boolean;
}
export const QUIET_WORLD: World = { tips: 0, boosts: 0, isSeason: false };

export const TIP_BONUS = 0.1;
export const REPUTATION_STEP = 0.04;
export const XP_BONUS = 0.02;
export const SEASON_BONUS = 0.15;
const PAIR_BONUS = [0.02, 0.002];
/** Toutes ces visites valent le premier point d'expérience. */
export const XP_UNIT = 1e9;
/** Part de la production quand la page est fermée. */
const CLOSED_SHARE = 0.25;

export const countOf = (game: Game, id: AddId): number => game.adds[id] ?? 0;
export const hasSkill = (game: Game, id: SkillId): boolean => game.skills.includes(id);
export const reputationOf = (game: Game, { tips }: World): number => (tips + game.trophies.length) * REPUTATION_STEP;

const owned = (game: Game): Upgrade[] => game.upgrades.flatMap((id) => UPGRADE_BY_ID.get(id) ?? []);

/** Prix de `count` exemplaires de plus. */
export const addPrice = (game: Game, id: AddId, count = 1): number => {
  const { price } = ADDS.find((entry) => entry.id === id)!;
  const first = price * GROWTH ** countOf(game, id) * (hasSkill(game, 'hosting') ? 0.9 : 1);
  return Math.ceil((first * (GROWTH ** count - 1)) / (GROWTH - 1));
};

/** Combien on peut en acheter d'un coup avec ses points. */
export const affordable = (game: Game, id: AddId): number => {
  let count = Math.floor(Math.log(1 + (game.points * (GROWTH - 1)) / addPrice(game, id)) / Math.log(GROWTH));
  while (count > 0 && addPrice(game, id, count) > game.points) count -= 1;
  return Math.max(0, count);
};

export const upgradePrice = (game: Game, { price }: Upgrade): number => Math.ceil(price * (hasSkill(game, 'opensource') ? 2 / 3 : 1));

/** Palier atteint par un ajout : il donne aussi son apparence. */
export const tierOf = (game: Game, id: AddId): number => owned(game).filter((upgrade) => upgrade.type === 'tier' && upgrade.add === id).length;

/** Améliorations proposées, de la moins chère à la plus chère. */
export const openUpgrades = (game: Game, world: World): Upgrade[] => {
  const reputation = reputationOf(game, world);
  const bought = new Set(game.upgrades);
  return UPGRADES.filter(
    ({ id, needs }) =>
      !bought.has(id) &&
      game.visits >= (needs.visits ?? 0) &&
      game.handMade >= (needs.handMade ?? 0) &&
      game.popups >= (needs.popups ?? 0) &&
      reputation >= (needs.reputation ?? 0) &&
      Object.entries(needs.adds ?? {}).every(([add, count]) => countOf(game, add as AddId) >= count)
  );
};

/** Ce qui multiplie toute la production, hors pop-ups et coups de pouce. */
const lasting = (game: Game, world: World): number => {
  const reputation = reputationOf(game, world);
  let factor = (1 + TIP_BONUS * world.tips) * (1 + XP_BONUS * game.xp);
  for (const upgrade of owned(game)) {
    if (upgrade.type === 'global') factor *= 1 + upgrade.bonus;
    if (upgrade.type === 'moderator') factor *= 1 + reputation * upgrade.factor;
  }
  if (hasSkill(game, 'css')) factor *= 1.25;
  if (hasSkill(game, 'community')) factor *= 1.5;
  if (hasSkill(game, 'guru')) factor *= 2;
  if (hasSkill(game, 'legend')) factor *= 2;
  return factor;
};

const isRunning = (now: number) => ({ from, until }: Effect): boolean => from <= now && now < until;

/** Production d'un ajout, exemplaires, paliers et ententes compris, avant ce qui vaut pour toute la page. */
const addRate = (game: Game, id: AddId, upgrades: Upgrade[]): number => {
  const count = countOf(game, id);
  if (count === 0) return 0;
  let rate = count * ADDS.find((entry) => entry.id === id)!.rate;
  for (const upgrade of upgrades) {
    if (upgrade.type === 'tier' && upgrade.add === id) rate *= 2;
    if (upgrade.type === 'pair' && upgrade.adds.includes(id)) {
      const side = upgrade.adds.indexOf(id);
      rate *= 1 + PAIR_BONUS[side] * countOf(game, upgrade.adds[1 - side]);
    }
  }
  return rate;
};

export interface Rates {
  /** Visites par seconde de chaque ajout. */
  adds: Record<AddId, number>;
  perSecond: number;
  /** Ce que donnerait la page sans pop-up ni coup de pouce. */
  usual: number;
  perClick: number;
  /** Visites par seconde des clics automatiques. */
  auto: number;
}

/** Tout ce que la page rapporte à cet instant. */
export const ratesOf = (game: Game, world: World, now: number): Rates => {
  const upgrades = owned(game);
  const base = lasting(game, world);
  const running = game.effects.filter(isRunning(now));
  const passing = running.reduce((factor, effect) => (effect.type === 'rush' || effect.type === 'slow' ? factor * effect.factor : factor), 1) * (1 + world.boosts) * (world.isSeason ? 1 + SEASON_BONUS : 1);
  const adds = {} as Record<AddId, number>;
  let usual = 0;
  let perSecond = 0;
  for (const { id } of ADDS) {
    const rate = addRate(game, id, upgrades) * base;
    const buzz = running.reduce((factor, effect) => (effect.type === 'buzz' && effect.add === id ? factor * effect.factor : factor), 1);
    adds[id] = rate * buzz * passing;
    usual += rate;
    perSecond += adds[id];
  }
  const doubled = 2 ** upgrades.filter(({ type }) => type === 'click').length;
  const share = upgrades.filter(({ type }) => type === 'share').length * 0.01;
  const frenzy = running.reduce((factor, effect) => (effect.type === 'clicks' ? factor * effect.factor : factor), 1);
  const perClick = doubled * (1 + TIP_BONUS * world.tips) + share * perSecond;
  return {
    adds,
    usual,
    perSecond,
    perClick: perClick * frenzy,
    auto: perClick * upgrades.reduce((total, upgrade) => (upgrade.type === 'auto' ? total + upgrade.clicks : total), 0),
  };
};

export const closedShare = (game: Game): number => (hasSkill(game, 'broadband') ? 1 : hasSkill(game, 'unlimited') ? 0.5 : CLOSED_SHARE);

/** Ajoute des visites, et autant de points. */
export const gain = (game: Game, visits: number): Game =>
  visits > 0 && Number.isFinite(visits) ? { ...game, points: game.points + visits, visits: game.visits + visits, allTime: game.allTime + visits } : game;

export const click = (game: Game, world: World, now: number, count = 1): Game => {
  const made = ratesOf(game, world, now).perClick * count;
  return { ...gain(game, made), handMade: game.handMade + made, clicks: game.clicks + count };
};

/** Fait passer `seconds` avec la page ouverte. */
export const pass = (game: Game, world: World, now: number, seconds: number): Game => {
  const rates = ratesOf(game, world, now);
  const next = gain(game, (rates.perSecond + rates.auto) * seconds);
  const effects = game.effects.filter(({ until }) => until > now);
  return effects.length === game.effects.length ? next : { ...next, effects };
};

export const buyAdd = (game: Game, id: AddId, count = 1): Game | null => {
  const price = addPrice(game, id, count);
  if (count < 1 || price > game.points) return null;
  return { ...game, points: game.points - price, adds: { ...game.adds, [id]: countOf(game, id) + count } };
};

export const buyUpgrade = (game: Game, world: World, id: string): Game | null => {
  const upgrade = openUpgrades(game, world).find((candidate) => candidate.id === id);
  if (!upgrade || upgradePrice(game, upgrade) > game.points) return null;
  return { ...game, points: game.points - upgradePrice(game, upgrade), upgrades: [...game.upgrades, id] };
};

/** Visites offertes d'un coup par une astuce essayée. */
export const tipGift = (rates: Rates): number => Math.max(25, Math.round(rates.usual * 120));

/** Un ami vient voir la page, une fois par version. */
export const welcome = (game: Game, friend: string, rates: Rates): Game | null =>
  game.invited.includes(friend) ? null : { ...gain(game, tipGift(rates)), invited: [...game.invited, friend] };

// Refaire tout le site

/** Expérience que valent toutes ces visites. */
export const xpOf = (visits: number): number => Math.floor((visits / XP_UNIT) ** 0.25 + 1e-9);
export const visitsForXp = (xp: number): number => xp ** 4 * XP_UNIT;
export const xpToGain = (game: Game): number => Math.max(0, xpOf(game.allTime) - game.xp);
export const xpLeft = (game: Game): number => game.xp - SKILLS.reduce((spent, { id, price }) => (hasSkill(game, id) ? spent + price : spent), 0);

export const learn = (game: Game, id: SkillId): Game | null => {
  const skill = SKILLS.find((entry) => entry.id === id)!;
  return hasSkill(game, id) || skill.price > xpLeft(game) ? null : { ...game, skills: [...game.skills, id] };
};

export const looksOf = ({ rebuilds }: Game): Look[] => LOOKS.slice(0, rebuilds + 1);

/** Repart d'une page vide, avec l'expérience gagnée ; les trophées et les compétences restent. */
export const rebuild = (game: Game): Game => {
  const rebuilds = game.rebuilds + 1;
  return {
    ...game,
    points: 0,
    visits: 0,
    handMade: 0,
    adds: hasSkill(game, 'template') ? { star: 10, guestbook: 5 } : {},
    upgrades: [],
    effects: [],
    invited: [],
    xp: game.xp + xpToGain(game),
    rebuilds,
    look: LOOKS[Math.min(rebuilds, LOOKS.length - 1)],
  };
};

// Sauvegarde

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const listOf = (value: unknown, known: (id: string) => boolean): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && known(id)))] : [];

/** Relit une sauvegarde sans jamais lui faire confiance : ce qui est abîmé reprend sa valeur de départ. */
export const parseGame = (stored: unknown, now: number): Game | null => {
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return null;
  const saved = stored as Record<string, unknown>;
  const game = newGame(now);
  for (const key of ['points', 'visits', 'allTime', 'handMade', 'clicks', 'xp', 'rebuilds', 'popups', 'fooled', 'published', 'createdAt', 'savedAt'] as const) {
    if (isCount(saved[key])) game[key] = saved[key];
  }
  const adds = (typeof saved.adds === 'object' && saved.adds) || {};
  for (const { id } of ADDS) {
    const count = (adds as Record<string, unknown>)[id];
    if (isCount(count)) game.adds[id] = Math.floor(count);
  }
  return {
    ...game,
    title: typeof saved.title === 'string' && saved.title.trim() !== '' ? saved.title.slice(0, 40) : null,
    upgrades: listOf(saved.upgrades, (id) => UPGRADE_BY_ID.has(id)),
    trophies: listOf(saved.trophies, () => true),
    skills: listOf(saved.skills, (id) => SKILLS.some((skill) => skill.id === id)) as SkillId[],
    look: LOOKS.find((look) => look === saved.look) ?? 'personal',
    invited: listOf(saved.invited, () => true),
    hasCheated: saved.hasCheated === true,
    // Une horloge réglée dans le futur ferait attendre la page des années.
    savedAt: Math.min(game.savedAt, now),
  };
};
