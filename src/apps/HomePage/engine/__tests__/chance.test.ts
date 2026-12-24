import { describe, expect, it } from 'vitest';

import { newGame, QUIET_WORLD, ratesOf } from '../game';
import { formatDelay, formatNumber } from '../numbers';
import { answerPopup, chainVisits, continuesChain, drawPopup, nextWait, POPUP_KINDS, seeThroughAlert } from '../popups';
import { seasonOf } from '../seasons';
import { ALL_TROPHIES, award, earnedTrophies } from '../trophies';

const page = { ...newGame(0), points: 1_000, adds: { star: 50 }, popups: 10 };
const rates = ratesOf(page, QUIET_WORLD, 0);

describe('page perso : fenêtres publicitaires', () => {
  it('la première annonce est celle du millionième visiteur', () => {
    for (const random of [0, 0.5, 0.99]) expect(drawPopup(newGame(0), random)).toBe('million');
    const drawn = new Set(Array.from({ length: 1000 }, (_, index) => drawPopup(page, index / 1000)));
    expect([...drawn].sort()).toEqual([...POPUP_KINDS].sort());
  });

  it('la page à la une multiplie la production, puis tout redevient normal', () => {
    const { game } = answerPopup(page, 'frontpage', rates, 0, 0);
    expect(ratesOf(game, QUIET_WORLD, 76_000).perSecond).toBeCloseTo(rates.perSecond * 7);
    expect(ratesOf(game, QUIET_WORLD, 77_000).perSecond).toBeCloseTo(rates.perSecond);
    // Une seconde annonce prolonge l'effet sans le multiplier par lui-même.
    const again = answerPopup(game, 'frontpage', rates, 10_000, 0).game;
    expect(ratesOf(again, QUIET_WORLD, 20_000).perSecond).toBeCloseTo(rates.perSecond * 7);
  });

  it('croire à la fausse alerte coûte la moitié des visites ; la refermer rapporte', () => {
    const fooled = answerPopup(page, 'alert', rates, 0, 0).game;
    expect(fooled.fooled).toBe(1);
    expect(ratesOf(fooled, QUIET_WORLD, 1).perSecond).toBeCloseTo(rates.perSecond / 2);
    expect(seeThroughAlert(page, rates).game.visits).toBeGreaterThan(page.visits);
  });

  it('la chaîne n’aligne que des 7 et finit par casser', () => {
    for (const link of [0, 1, 2]) expect(String(chainVisits(rates, link))).toMatch(/^7+$/);
    expect(continuesChain(rates, 0, 0.01)).toBe(false);
    expect(continuesChain(rates, 20, 0.99)).toBe(false);
  });

  it('vient plus souvent avec les bonnes améliorations', () => {
    expect(nextWait({ ...page, upgrades: ['yes', 'always'] }, 0.5)).toBeCloseTo(nextWait(page, 0.5) * 0.36);
  });
});

describe('page perso : trophées, fêtes et nombres', () => {
  it('ne donne un trophée qu’une fois, et seulement un trophée connu', () => {
    const earned = earnedTrophies({ ...page, allTime: 5_000, clicks: 60 }, { ...QUIET_WORLD, tips: 12 }, 10);
    expect(earned).toEqual(expect.arrayContaining(['visits-0', 'visits-3', 'clicks-0', 'tips-1', 'star-0', 'rate-0']));
    expect(earned).not.toContain('visits-4');
    expect(earned.every((id) => ALL_TROPHIES.includes(id))).toBe(true);
    const first = award(page, earned);
    expect(first.news).toEqual(earned);
    expect(award(first.game, earned)).toEqual({ game: first.game, news: [] });
  });

  it('suit le calendrier de Windows', () => {
    expect(seasonOf(new Date(2005, 11, 24))).toBe('christmas');
    expect(seasonOf(new Date(2005, 11, 31))).toBe('newyear');
    expect(seasonOf(new Date(2006, 9, 31))).toBe('halloween');
    expect(seasonOf(new Date(2000, 0, 1))).toBe('y2k');
    expect(seasonOf(new Date(2005, 7, 15))).toBeNull();
  });

  it('écrit les grands nombres dans les deux langues', () => {
    expect(formatNumber(482_913, 'fr')).toBe('482\u00a0913');
    expect(formatNumber(1_000_000, 'fr')).toBe('1\u00a0million');
    expect(formatNumber(5.2e9, 'fr')).toBe('5,2\u00a0milliards');
    expect(formatNumber(5.2e9, 'en')).toBe('5.2\u00a0billion');
    expect(formatNumber(0.4, 'fr', 1)).toBe('0,4');
    expect(formatNumber(999_999.9, 'en')).toBe('999,999');
    expect(formatNumber(3e80, 'fr')).toContain('× 10^80');
    expect(formatDelay(67_000)).toBe('1:07');
  });
});
