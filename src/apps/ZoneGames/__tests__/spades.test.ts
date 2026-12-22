import { describe, expect, it } from 'vitest';
import { Card } from '@/apps/Solitaire/game';
import { collect, dealHand, DOUBLE_NIL, legalCards, placeBid, playCard, scoreTeam, SpadesGame, trickWinner, whyIllegal, winnerOf } from '../spades';
import { chooseBid, chooseCard, estimateTricks } from '../spadesPlayer';
import type { Level } from '../zoneSettings';

/** Carte par sa couleur (0 trèfle, 1 carreau, 2 cœur, 3 pique) et son rang (1 pour l'as). */
const card = (suit: number, rank: number): Card => suit * 13 + rank - 1;

/** Suite pseudo-aléatoire : les mêmes parties à chaque essai. */
const seeded = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const shuffled = (random: () => number): Card[] => {
  const deck = Array.from({ length: 52 }, (_, index) => index);
  for (let index = 51; index > 0; index--) {
    const at = Math.floor(random() * (index + 1));
    [deck[index], deck[at]] = [deck[at], deck[index]];
  }
  return deck;
};

const table = (hands: Card[][], changes: Partial<SpadesGame> = {}): SpadesGame => ({ ...dealHand(undefined, undefined, 3), hands, phase: 'playing', bids: [3, 3, 3, 3], turn: 0, ...changes });

/** Joue une partie entière ; `levels` : un niveau par équipe. */
const playGame = (random: () => number, levels: [Level, Level], check?: (game: SpadesGame, played: Card) => void): SpadesGame => {
  let game = dealHand(undefined, shuffled(random), Math.floor(random() * 4));
  for (let guard = 0; guard < 20000; guard++) {
    const level = levels[game.turn % 2];
    if (game.phase === 'gameOver') return game;
    if (game.phase === 'handOver') game = dealHand(game, shuffled(random));
    else if (game.phase === 'bidding') game = placeBid(game, chooseBid(game, level));
    else if (game.trick.length === 4) game = collect(game);
    else {
      const played = chooseCard(game, level);
      check?.(game, played);
      game = playCard(game, played);
    }
  }
  throw new Error('partie sans fin');
};

describe('règles', () => {
  it('fournit la couleur, et n’entame pas à pique avant qu’il soit joué', () => {
    const hand = [card(3, 1), card(2, 5), card(0, 9)];
    const lead = table([hand, [], [], []]);
    expect(whyIllegal(lead, card(3, 1))).toBe('spades');
    expect(legalCards(lead)).toEqual([card(2, 5), card(0, 9)]);
    expect(legalCards({ ...lead, isBroken: true })).toEqual(hand);
    expect(legalCards(table([[card(3, 1), card(3, 2)], [], [], []]))).toHaveLength(2);
    const follow = { ...lead, trick: [{ seat: 3, card: card(2, 12) }] };
    expect(whyIllegal(follow, card(3, 1))).toBe('follow');
    expect(legalCards(follow)).toEqual([card(2, 5)]);
  });

  it('pique coupe, sinon la plus forte de la couleur demandée', () => {
    expect(trickWinner([{ seat: 0, card: card(1, 10) }, { seat: 1, card: card(1, 5) }, { seat: 2, card: card(1, 13) }, { seat: 3, card: card(0, 1) }]).seat).toBe(2);
    expect(trickWinner([{ seat: 0, card: card(1, 1) }, { seat: 1, card: card(3, 4) }, { seat: 2, card: card(3, 11) }, { seat: 3, card: card(1, 3) }]).seat).toBe(2);
  });

  it('compte les contrats comme l’aide de Windows XP', () => {
    expect(scoreTeam([3, 3], [4, 2], 0).total).toBe(60);
    expect(scoreTeam([3, 3], [4, 3], 0)).toMatchObject({ contract: 60, bonus: 1, bags: 1, total: 61 });
    expect(scoreTeam([3, 3], [2, 3], 0)).toMatchObject({ contract: -60, bags: 0, total: -60 });
    expect(scoreTeam([3, 3], [4, 4], 9)).toMatchObject({ penalty: -100, total: -38 });
    expect(scoreTeam([0, 4], [0, 4], 0).total).toBe(140);
    expect(scoreTeam([0, 4], [1, 4], 0)).toMatchObject({ nil: -100, bags: 1, total: -59 });
    expect(scoreTeam([DOUBLE_NIL, 4], [0, 3], 0)).toMatchObject({ nil: 200, contract: -40, total: 160 });
  });

  it('gagne à 500, ou quand l’autre tombe à -200 ; une égalité continue', () => {
    expect(winnerOf([499, 300])).toBeNull();
    expect(winnerOf([505, 520])).toBe(1);
    expect(winnerOf([510, 510])).toBeNull();
    expect(winnerOf([20, -200])).toBe(0);
  });
});

describe('joueurs simulés', () => {
  it('annonce selon ses honneurs et ses piques', () => {
    const strong = [card(3, 1), card(3, 13), card(3, 12), card(3, 9), card(3, 8), card(2, 1), card(1, 1), card(1, 13), card(0, 2), card(0, 3), card(0, 4), card(2, 5), card(2, 6)];
    expect(estimateTricks(strong)).toBeGreaterThan(6);
    const weak = [card(3, 2), card(2, 2), card(2, 3), card(2, 4), card(2, 6), card(1, 2), card(1, 3), card(1, 4), card(1, 5), card(0, 2), card(0, 3), card(0, 4), card(0, 6)];
    expect(chooseBid(table([weak, [], [], []], { phase: 'bidding', bids: [null, 3, 3, 3] }), 1)).toBe(0);
  });

  it('laisse le pli au partenaire et prend au plus juste en dernier', () => {
    const trick = [{ seat: 1, card: card(2, 4) }, { seat: 2, card: card(2, 1) }, { seat: 3, card: card(2, 7) }];
    expect(chooseCard(table([[card(2, 13), card(2, 3)], [], [], []], { trick }), 1)).toBe(card(2, 3));
    const against = [{ seat: 1, card: card(2, 11) }, { seat: 2, card: card(2, 5) }, { seat: 3, card: card(2, 7) }];
    expect(chooseCard(table([[card(2, 13), card(2, 12), card(2, 3)], [], [], []], { trick: against }), 1)).toBe(card(2, 12));
  });

  it('un contrat à zéro joue la plus forte carte qui ne prend pas', () => {
    const trick = [{ seat: 3, card: card(2, 10) }];
    expect(chooseCard(table([[card(2, 13), card(2, 9), card(2, 3)], [], [], []], { trick, bids: [0, 4, 4, 4] }), 1)).toBe(card(2, 9));
  });

  it('ne joue que des cartes permises, sur 300 parties', () => {
    const random = seeded(7);
    let made = 0;
    let contracts = 0;
    for (let index = 0; index < 300; index++) {
      const levels = [index % 3, (index + 1) % 3] as [Level, Level];
      const game = playGame(random, levels, (current, played) => {
        if (whyIllegal(current, played) !== null || !current.hands[current.turn].includes(played)) throw new Error('coup interdit');
      });
      expect(winnerOf(game.scores)).not.toBeNull();
      for (const { taken, teams } of game.history) {
        expect(taken.reduce((sum, tricks) => sum + tricks)).toBe(13);
        for (const team of teams) {
          contracts++;
          if (team.contract >= 0) made++;
        }
      }
    }
    // Des joueurs raisonnables remplissent la plupart de leurs contrats.
    expect(made / contracts).toBeGreaterThan(0.6);
  });

  it('un expert bat un débutant', () => {
    const random = seeded(11);
    let wins = 0;
    for (let index = 0; index < 200; index++) if (winnerOf(playGame(random, [2, 0]).scores) === 0) wins++;
    expect(wins).toBeGreaterThan(110);
  });
});
