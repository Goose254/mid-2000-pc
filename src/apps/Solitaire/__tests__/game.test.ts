import { describe, expect, it } from 'vitest';
import { canRecycle, deal, draw, Game, GameRules, isWon, move, sendAllHome, shuffledDeck, tick, timeBonus, turnUp } from '../game';

const RULES: GameRules = { drawCount: 3, scoring: 'standard', isTimed: true };
const CLUBS = 0;
const DIAMONDS = 13;
const HEARTS = 26;
const SPADES = 39;

/** Partie vide, à garnir selon le test. */
const table = (parts: Partial<Game>, rules = RULES): Game => ({
  ...deal(rules),
  stock: [],
  tableau: Array.from({ length: 7 }, () => ({ down: [], up: [] })),
  ...parts,
});
const column = (index: number) => ({ kind: 'tableau', index }) as const;
const home = (index: number) => ({ kind: 'foundation', index }) as const;

describe('distribution', () => {
  it('répartit les 52 cartes, la dernière de chaque colonne visible', () => {
    const game = deal(RULES);
    expect(game.stock).toHaveLength(24);
    expect(game.tableau.map(({ down, up }) => [down.length, up.length])).toEqual([0, 1, 2, 3, 4, 5, 6].map((down) => [down, 1]));
    const all = [...game.stock, ...game.tableau.flatMap(({ down, up }) => [...down, ...up])];
    expect(new Set(all).size).toBe(52);
  });

  it('mélange toutes les cartes', () => {
    expect([...shuffledDeck()].sort((a, b) => a - b)).toEqual(Array.from({ length: 52 }, (_, index) => index));
  });
});

describe('talon', () => {
  it('tire trois cartes, puis se reconstitue dans le même ordre', () => {
    const start = table({ stock: [1, 2, 3, 4] });
    const first = draw(start)!;
    expect(first.waste).toEqual([4, 3, 2]);
    const second = draw(first)!;
    expect(second).toMatchObject({ waste: [4, 3, 2, 1], stock: [], fanned: 1 });
    expect(draw(second)).toMatchObject({ stock: [1, 2, 3, 4], waste: [], passes: 1 });
  });

  it('facture les passages : 100 points carte par carte, 20 dès le quatrième par trois', () => {
    const spent = { waste: [1], score: 150 };
    expect(draw(table(spent, { ...RULES, drawCount: 1 }))!.score).toBe(50);
    expect(draw(table({ ...spent, passes: 2 }))!.score).toBe(150);
    expect(draw(table({ ...spent, passes: 3 }))!.score).toBe(130);
  });

  it('ne repasse pas indéfiniment à Las Vegas', () => {
    const vegas = (drawCount: 1 | 3, passes: number) => canRecycle(table({ waste: [1], passes }, { ...RULES, drawCount, scoring: 'vegas' }));
    expect(vegas(1, 0)).toBe(false);
    expect([vegas(3, 0), vegas(3, 1), vegas(3, 2)]).toEqual([true, true, false]);
  });
});

describe('déplacements', () => {
  it('alterne les couleurs en descendant', () => {
    const game = table({ tableau: [[SPADES + 7], [HEARTS + 6], [CLUBS + 6]].map((up) => ({ down: [], up })) });
    expect(move(game, column(1), 1, column(0))!.tableau[0].up).toEqual([SPADES + 7, HEARTS + 6]);
    expect(move(game, column(2), 1, column(0))).toBeNull();
  });

  it('déplace une suite entière, un roi seulement sur une colonne vide', () => {
    const game = table({ tableau: [{ down: [5], up: [SPADES + 12, HEARTS + 11] }, { down: [], up: [] }] });
    const next = move(game, column(0), 2, column(1))!;
    expect(next.tableau[1].up).toEqual([SPADES + 12, HEARTS + 11]);
    expect(move(game, column(0), 1, column(1))).toBeNull();
    expect(turnUp(next, 0)).toMatchObject({ score: 5, tableau: [{ down: [], up: [5] }, {}] });
  });

  it('monte les couleurs depuis l\'as et compte les points', () => {
    const start = table({ waste: [DIAMONDS + 1, DIAMONDS], score: 0 });
    const ace = move(start, { kind: 'waste' }, 1, home(2))!;
    expect(ace.score).toBe(10);
    const two = move(ace, { kind: 'waste' }, 1, home(2))!;
    expect(two.foundations[2]).toEqual([DIAMONDS, DIAMONDS + 1]);
    expect(move(start, { kind: 'waste' }, 1, home(0))!.foundations[0]).toEqual([DIAMONDS]);
    expect(move(table({ waste: [DIAMONDS + 1] }), { kind: 'waste' }, 1, home(0))).toBeNull();
  });

  it('compte en dollars à Las Vegas', () => {
    const vegas: GameRules = { ...RULES, scoring: 'vegas' };
    expect(deal(vegas).score).toBe(-52);
    expect(deal(vegas, undefined, -30).score).toBe(-82);
    expect(move(table({ waste: [CLUBS] }, vegas), { kind: 'waste' }, 1, home(0))!.score).toBe(-47);
  });

  it('envoie d\'un coup tout ce qui peut monter', () => {
    const game = table({ waste: [CLUBS + 1], tableau: [{ down: [], up: [CLUBS + 2] }, { down: [], up: [CLUBS] }] });
    expect(sendAllHome(game)!.foundations[0]).toEqual([CLUBS, CLUBS + 1, CLUBS + 2]);
    expect(sendAllHome(table({ waste: [5] }))).toBeNull();
  });
});

describe('fin de partie', () => {
  it('perd deux points toutes les dix secondes, jamais sous zéro', () => {
    let game = table({ score: 3, isStarted: true });
    for (let second = 0; second < 20; second++) game = tick(game);
    expect(game).toMatchObject({ seconds: 20, score: 0 });
    expect(tick(table({})).seconds).toBe(0);
  });

  it('reconnaît la victoire et accorde la prime', () => {
    const foundations = [0, 1, 2, 3].map((suit) => Array.from({ length: 13 }, (_, rank) => suit * 13 + rank));
    expect(isWon(table({ foundations }))).toBe(true);
    expect(timeBonus(table({ seconds: 100 }))).toBe(7000);
    expect(timeBonus(table({ seconds: 20 }))).toBe(0);
  });
});
