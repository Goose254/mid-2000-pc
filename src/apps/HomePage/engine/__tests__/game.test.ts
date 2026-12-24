import { describe, expect, it } from 'vitest';

import { ADDS, GROWTH, SKILLS, UPGRADE_BY_ID, UPGRADES } from '../catalog';
import {
  addPrice, affordable, buyAdd, buyUpgrade, click, closedShare, gain, Game, learn, looksOf, newGame, openUpgrades, parseGame, pass, QUIET_WORLD, ratesOf, rebuild, tierOf,
  tipGift, visitsForXp, World, xpLeft, xpOf, xpToGain,
} from '../game';

const rich = (changes: Partial<Game> = {}): Game => ({ ...newGame(0), points: 1e30, visits: 1e30, allTime: 1e30, ...changes });
const rate = (game: Game, world: World = QUIET_WORLD, now = 0) => ratesOf(game, world, now).perSecond;

describe('page perso : visites et achats', () => {
  it('compte un clic, puis ce que rapportent les ajouts', () => {
    const clicked = click(newGame(0), QUIET_WORLD, 0);
    expect(clicked).toMatchObject({ points: 1, visits: 1, allTime: 1, handMade: 1, clicks: 1 });
    const page = { ...newGame(0), adds: { star: 10 } };
    expect(pass(page, QUIET_WORLD, 0, 60).visits).toBeCloseTo(120);
  });

  it('vend un exemplaire de plus 15 % plus cher', () => {
    const first = addPrice(rich(), 'star');
    expect(first).toBe(15);
    expect(addPrice(rich({ adds: { star: 1 } }), 'star')).toBe(Math.ceil(15 * GROWTH));
    expect(addPrice(rich(), 'star', 2)).toBe(Math.ceil(15 + 15 * GROWTH));
  });

  it('refuse un achat trop cher sans rien prendre', () => {
    expect(buyAdd({ ...newGame(0), points: 14 }, 'star')).toBeNull();
    expect(buyUpgrade({ ...newGame(0), points: 1e9 }, QUIET_WORLD, 'star-0')).toBeNull();
    expect(buyAdd({ ...newGame(0), points: 20 }, 'star')).toMatchObject({ points: 5, adds: { star: 1 } });
  });

  it('achète juste ce que les points permettent', () => {
    for (const points of [0, 14, 15, 100, 12_345, 1e9]) {
      const game = { ...newGame(0), points };
      const count = affordable(game, 'star');
      expect(count === 0 || addPrice(game, 'star', count) <= points).toBe(true);
      expect(addPrice(game, 'star', count + 1)).toBeGreaterThan(points);
    }
  });

  it('double un ajout à chaque palier', () => {
    const page = rich({ adds: { midi: 5 } });
    const better = buyUpgrade(page, QUIET_WORLD, 'midi-0')!;
    expect(rate(better)).toBeCloseTo(rate(page) * 2);
    expect(tierOf(better, 'midi')).toBe(1);
    expect(openUpgrades(better, QUIET_WORLD).map(({ id }) => id)).toContain('midi-1');
    expect(openUpgrades(better, QUIET_WORLD).map(({ id }) => id)).not.toContain('midi-0');
  });

  it('propose des améliorations toutes différentes, de la moins chère à la plus chère', () => {
    expect(UPGRADE_BY_ID.size).toBe(UPGRADES.length);
    expect(UPGRADES.map(({ price }) => price)).toEqual(UPGRADES.map(({ price }) => price).sort((one, other) => one - other));
  });

  it('chaque ajout rapporte plus que le précédent, et coûte plus cher par visite', () => {
    ADDS.slice(1).forEach((add, index) => {
      expect(add.rate).toBeGreaterThan(ADDS[index].rate);
      expect(add.price / add.rate).toBeGreaterThan(ADDS[index].price / ADDS[index].rate * 0.9);
    });
  });
});

describe('page perso : ce qui vient de Windows', () => {
  const page: Game = { ...newGame(0), adds: { star: 100 } };

  it('une astuce essayée vaut 10 % de plus, pour toujours', () => {
    expect(rate(page, { ...QUIET_WORLD, tips: 5 })).toBeCloseTo(rate(page) * 1.5);
    expect(tipGift(ratesOf(newGame(0), QUIET_WORLD, 0))).toBe(25);
  });

  it('un coup de pouce et une fête s’ajoutent à la production, pas à l’habitude', () => {
    const boosted = ratesOf(page, { tips: 0, boosts: 0.5, isSeason: true }, 0);
    expect(boosted.perSecond).toBeCloseTo(rate(page) * 1.5 * 1.15);
    expect(boosted.usual).toBeCloseTo(rate(page));
  });

  it('les clics automatiques ne profitent pas du canard', () => {
    const effects = [{ type: 'clicks' as const, factor: 77, from: 0, until: 1000 }];
    const game = { ...page, upgrades: ['book'], effects };
    const calm = ratesOf({ ...game, effects: [] }, QUIET_WORLD, 500);
    const wild = ratesOf(game, QUIET_WORLD, 500);
    expect(wild.perClick).toBeCloseTo(calm.perClick * 77);
    expect(wild.auto).toBeCloseTo(calm.auto);
    expect(ratesOf(game, QUIET_WORLD, 1000).perClick).toBeCloseTo(calm.perClick);
  });
});

describe('page perso : refaire tout le site', () => {
  it('demande un milliard de visites pour le premier point d’expérience', () => {
    expect(xpOf(visitsForXp(1) - 1e3)).toBe(0);
    for (const xp of [1, 2, 7, 40]) expect(xpOf(visitsForXp(xp))).toBe(xp);
  });

  it('garde les trophées et les compétences, pas la page', () => {
    const before = { ...rich({ allTime: 16e9, adds: { star: 50 }, upgrades: ['star-0'], trophies: ['visits-0'] }) };
    expect(xpToGain(before)).toBe(2);
    const after = rebuild(before);
    expect(after).toMatchObject({ points: 0, visits: 0, adds: {}, upgrades: [], trophies: ['visits-0'], xp: 2, rebuilds: 1, look: 'flash', allTime: 16e9 });
    expect(looksOf(after)).toEqual(['personal', 'flash']);
    expect(xpToGain(after)).toBe(0);
    const skilled = learn(after, 'template')!;
    expect(xpLeft(skilled)).toBe(1);
    expect(learn(skilled, 'template')).toBeNull();
    expect(learn(skilled, 'unlimited')).toBeNull();
    expect(rebuild(skilled).adds).toEqual({ star: 10, guestbook: 5 });
  });

  it('la page fermée garde une part des visites, que les compétences agrandissent', () => {
    expect(closedShare(newGame(0))).toBe(0.25);
    expect(closedShare({ ...newGame(0), skills: ['unlimited'] })).toBe(0.5);
    expect(closedShare({ ...newGame(0), skills: ['unlimited', 'broadband'] })).toBe(1);
    expect(SKILLS.map(({ price }) => price)).toEqual(SKILLS.map(({ price }) => price).sort((one, other) => one - other));
  });
});

describe('page perso : sauvegarde', () => {
  it('se relit telle quelle', () => {
    const game: Game = { ...rich({ title: 'Chez moi', adds: { star: 3 }, upgrades: ['star-0'], skills: ['template'], look: 'blog', savedAt: 5 }) };
    expect(parseGame(JSON.parse(JSON.stringify(game)), 10)).toEqual({ ...game, effects: [] });
  });

  it('survit à une sauvegarde abîmée', () => {
    expect(parseGame(null, 0)).toBeNull();
    expect(parseGame('x', 0)).toBeNull();
    const damaged = parseGame({ points: -3, visits: 'beaucoup', adds: { star: 2.7, tank: 4, snow: null }, upgrades: ['star-0', 'star-0', 7, 'rien'], skills: 'guru', look: 'futur', savedAt: 9e15 }, 1000)!;
    expect(damaged).toMatchObject({ points: 0, visits: 0, adds: { star: 2 }, upgrades: ['star-0'], skills: [], look: 'personal', savedAt: 1000 });
    expect(Number.isFinite(ratesOf(damaged, QUIET_WORLD, 0).perSecond)).toBe(true);
  });

  it('ne compte jamais de visites négatives ni infinies', () => {
    const game = newGame(0);
    expect(gain(game, -5)).toBe(game);
    expect(gain(game, Infinity)).toBe(game);
    expect(gain(game, NaN)).toBe(game);
  });
});
