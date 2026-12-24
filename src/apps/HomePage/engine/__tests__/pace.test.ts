import { describe, expect, it } from 'vitest';

import { SHAREWARE } from '@/apps/Shareware/catalog';
import { ADDS } from '../catalog';
import { addPrice, buyAdd, buyUpgrade, click, countOf, Game, gain, newGame, openUpgrades, pass, ratesOf, tipGift, upgradePrice, World } from '../game';
import { award, earnedTrophies } from '../trophies';

const CLICKS = 2;
const TIP_EVERY = 180;

/** Un joueur curieux : deux clics par seconde, une astuce toutes les trois minutes, aucune publicité. Il achète ce qui se rembourse le plus vite. */
const play = (minutes: number): Record<string, number> => {
  const bought: Record<string, number> = {};
  const left = SHAREWARE.map(({ id, price }) => ({ id, price }));
  let game: Game = newGame(0);
  let tips = 0;
  for (let second = 0; second < minutes * 60 && left.length > 0; second += 1) {
    const now = second * 1000;
    const world: World = { tips, boosts: 0, isSeason: false };
    const incomeOf = (page: Game) => {
      const { usual, perClick, auto } = ratesOf(page, world, now);
      return usual + CLICKS * perClick + auto;
    };
    game = pass(click(game, world, now, CLICKS), world, now, 1);
    if (second > 0 && second % TIP_EVERY === 0) {
      tips += 1;
      game = gain(game, tipGift(ratesOf(game, world, now)));
    }
    // Le programme voulu d'abord, dès qu'il coûte moins de quatre minutes de visites.
    if (game.points >= left[0].price && (left.length === SHAREWARE.length || left[0].price < incomeOf(game) * 240)) {
      const { id, price } = left.shift()!;
      bought[id] = second / 60;
      game = { ...game, points: game.points - price };
    }
    for (let guard = 0; guard < 40; guard += 1) {
      const income = incomeOf(game);
      const offers = [
        ...ADDS.map(({ id }) => ({ cost: addPrice(game, id), after: { ...game, adds: { ...game.adds, [id]: countOf(game, id) + 1 } }, buy: () => buyAdd(game, id) })),
        ...openUpgrades(game, world)
          .filter(({ type }) => type !== 'popups')
          .map((upgrade) => ({ cost: upgradePrice(game, upgrade), after: { ...game, upgrades: [...game.upgrades, upgrade.id] }, buy: () => buyUpgrade(game, world, upgrade.id) })),
      ].filter(({ cost }) => cost < game.points + income * 600);
      const best = offers.reduce<{ cost: number; time: number; buy: () => Game | null } | null>((choice, { cost, after, buy }) => {
        const more = incomeOf(after) - income;
        const time = more > 0 ? cost / more + Math.max(0, cost - game.points) / income : Infinity;
        return time < (choice?.time ?? Infinity) ? { cost, time, buy } : choice;
      }, null);
      const next = best && best.cost <= game.points ? best.buy() : null;
      if (!next) break;
      game = next;
    }
    game = award(game, earnedTrophies(game, world, ratesOf(game, world, now).usual)).game;
  }
  return bought;
};

describe('rythme du jeu', () => {
  it('fait gagner Pixel en quelques minutes, et le dernier programme en une soirée', () => {
    const minutes = Object.values(play(240));
    expect(minutes).toHaveLength(SHAREWARE.length);
    expect(minutes[0]).toBeGreaterThan(3);
    expect(minutes[0]).toBeLessThan(10);
    expect(minutes[minutes.length - 1]).toBeGreaterThan(60);
    expect(minutes[minutes.length - 1]).toBeLessThan(200);
    // Jamais deux programmes d'un coup, jamais une heure sans rien.
    minutes.slice(1).forEach((minute, index) => {
      expect(minute - minutes[index]).toBeGreaterThan(1);
      expect(minute - minutes[index]).toBeLessThan(60);
    });
  }, 60_000);
});
