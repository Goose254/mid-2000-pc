import { describe, expect, it } from 'vitest';
import { chooseCard, choosePass, collect, dealRound, HeartsGame, legalCards, pass, play, QUEEN_OF_SPADES, roundPoints, trickWinner } from '../game';

const card = (suit: number, rank: number) => suit * 13 + rank - 1;

/** Joue une donne entière, l'utilisateur compris. */
const playRound = (start: HeartsGame): HeartsGame => {
  let game = start.phase === 'passing' ? pass(start, choosePass(start.hands[0])) : start;
  while (game.phase === 'playing') {
    const chosen = chooseCard(game);
    expect(legalCards(game, game.turn)).toContain(chosen);
    game = play(game, chosen);
    if (game.trick.length === 4) game = collect(game);
  }
  return game;
};

describe('Dame de Pique', () => {
  it('commence par le deux de trèfle, après l’échange', () => {
    const game = dealRound();
    const chosen = game.hands[0].slice(0, 3);
    const next = pass(game, chosen);
    expect(next.hands.map((hand) => hand.length)).toEqual([13, 13, 13, 13]);
    expect(next.hands[1]).toEqual(expect.arrayContaining(chosen));
    expect(legalCards(next, next.turn)).toEqual([card(0, 2)]);
    expect(dealRound(3).phase).toBe('playing');
  });

  it('joue des parties entières sans tricher, 26 points par donne', () => {
    for (let round = 0; round < 20; round++) {
      const game = playRound(dealRound(round));
      expect(game.taken.reduce((sum, score) => sum + score)).toBe(26);
      expect(game.totals).toHaveLength(1);
      expect(game.phase).toBe('roundOver');
    }
  });

  it('donne le pli à la plus forte carte de la couleur demandée', () => {
    expect(trickWinner([{ player: 2, card: card(0, 10) }, { player: 3, card: card(2, 1) }, { player: 0, card: card(0, 1) }, { player: 1, card: card(0, 13) }])).toBe(0);
  });

  it('compte le grand chelem à l’envers', () => {
    expect(roundPoints([0, 26, 0, 0])).toEqual([26, 0, 26, 26]);
    expect(roundPoints([13, 3, 10, 0])).toEqual([13, 3, 10, 0]);
  });

  it('se défausse de la dame de pique dès que possible', () => {
    const game: HeartsGame = { ...dealRound(3), turn: 1, tricksPlayed: 4, trick: [{ player: 0, card: card(1, 5) }], hands: [[], [QUEEN_OF_SPADES, card(2, 1)], [], []] };
    expect(chooseCard(game)).toBe(QUEEN_OF_SPADES);
  });
});
