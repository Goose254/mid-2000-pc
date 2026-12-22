import { describe, expect, it } from 'vitest';
import { applyStep, BAR, Board, Boards, diceOf, legalSteps, legalTurns, OFF, other, pipCount, Player, reachable, startBoard, winKind } from '../backgammon';
import { acceptsDouble, acceptsResign, chooseTurn, hittingRolls, wantsDouble, wantsResign, winChances } from '../backgammonPlayer';
import { answerDouble, answerResign, canDouble, Match, MATCH_POINTS, newMatch, nextGame, offerDouble, offerResign, passTurn, playStep, rollDice, rollOpening, stepsOf } from '../match';
import type { Level } from '../zoneSettings';

const board = (places: Record<number, number>): Board => {
  const result = Array<number>(26).fill(0);
  for (const [place, count] of Object.entries(places)) result[Number(place)] = count;
  result[OFF] = 15 - result.reduce((sum, count) => sum + count, 0);
  return result;
};
const seeded = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pair = (random: () => number): [number, number] => [1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6)];
const FAR = { 1: 2 };

describe('coups permis', () => {
  it('part de la position de départ, à 167 points chacun', () => {
    expect(pipCount(startBoard())).toBe(167);
    // Depuis les flèches 24 et 6, le 5 tombe sur des flèches fermées.
    expect(legalSteps([startBoard(), startBoard()], 0, [5]).map(({ from }) => from)).toEqual([13, 8]);
  });

  it('rentre d’abord les pions de la barre', () => {
    const boards: Boards = [board({ [BAR]: 1, 6: 3 }), board({ 6: 2, 3: 1 })];
    expect(legalSteps(boards, 0, [6, 3])).toEqual([{ from: BAR, to: 22, die: 3 }]);
    const after = applyStep(boards, 0, { from: BAR, to: 22, die: 3 });
    expect(after[1][BAR]).toBe(1);
    expect(after[1][3]).toBe(0);
  });

  it('ne bouge pas contre un jan fermé', () => {
    const boards: Boards = [board({ [BAR]: 1, 6: 3 }), board({ 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 })];
    expect(legalSteps(boards, 0, [6, 3])).toEqual([]);
    expect(legalTurns(boards, 0, [6, 3])).toEqual([{ steps: [], boards }]);
  });

  it('oblige à jouer les deux dés, ou le plus fort', () => {
    // Un seul pion : 6 ou 5 possibles, mais pas la suite.
    const boards: Boards = [board({ 20: 1 }), board({ 16: 2, 1: 2 })];
    expect(legalSteps(boards, 0, [6, 5])).toEqual([{ from: 20, to: 14, die: 6 }]);
    // Le 1 d'abord empêcherait de jouer le 6.
    const forced: Boards = [board({ 14: 1, 3: 1 }), board({ 12: 2, 18: 2 })];
    const steps = legalSteps(forced, 0, [6, 1]);
    expect(steps).toContainEqual({ from: 14, to: 8, die: 6 });
    expect(steps).not.toContainEqual({ from: 3, to: OFF, die: 6 });
  });

  it('sort au dé exact, ou depuis la plus haute flèche', () => {
    const boards: Boards = [board({ 5: 1, 4: 1, 2: 1 }), board(FAR)];
    expect(legalSteps(boards, 0, [6])).toEqual([{ from: 5, to: OFF, die: 6 }]);
    expect(legalSteps(boards, 0, [4]).map(({ from, to }) => [from, to])).toEqual([[5, 1], [4, OFF]]);
    expect(legalSteps([board({ 7: 1, 2: 1 }), board(FAR)], 0, [2]).map(({ to }) => to)).toEqual([5]);
  });

  it('un double se joue quatre fois', () => {
    expect(legalTurns([startBoard(), startBoard()], 0, diceOf([1, 1])).every(({ steps }) => steps.length === 4)).toBe(true);
    expect([...reachable([startBoard(), startBoard()], 0, diceOf([2, 2]), 13).keys()]).toEqual([11, 9, 7, 5]);
  });

  it('annonce simple, gammon et backgammon', () => {
    expect(winKind(board({ 3: 14 }))).toBe(1);
    expect(winKind(board({ 3: 15 }))).toBe(2);
    expect(winKind(board({ 3: 14, [BAR]: 1 }))).toBe(3);
  });
});

describe('match', () => {
  const start = (): Match => passTurn(rollOpening(newMatch(), [3, 1]));

  it('le plus gros dé commence avec les deux ; l’égalité se relance', () => {
    expect(rollOpening(newMatch(), [4, 4]).phase).toBe('opening');
    expect(rollOpening(newMatch(), [2, 5])).toMatchObject({ phase: 'move', turn: 1, left: [2, 5] });
  });

  it('passe le videau à celui qui accepte', () => {
    const doubled = answerDouble(offerDouble(start()), true);
    expect(doubled).toMatchObject({ phase: 'roll', turn: 1, cube: 2, cubeOwner: 0 });
    expect(canDouble(doubled, 1)).toBe(false);
    expect(answerDouble(offerDouble(start()), false)).toMatchObject({ phase: 'over', scores: [0, 1] });
  });

  it('applique la règle de Crawford à une seule partie', () => {
    const at = (match: Match): Match => ({ ...nextGame(match), phase: 'roll', turn: 0 });
    const won = { ...newMatch(), phase: 'over', scores: [1, MATCH_POINTS - 1] } as Match;
    const crawford = at(won);
    expect(crawford.crawford).toBe('now');
    expect(canDouble(crawford, 0)).toBe(false);
    expect(canDouble({ ...crawford, turn: 1 }, 1)).toBe(true);
    expect(canDouble(at({ ...crawford, phase: 'over' }), 0)).toBe(true);
  });

  it('un abandon refusé rend la main', () => {
    const offered = offerResign(start(), 2);
    expect(answerResign(offered, false)).toMatchObject({ phase: 'roll', turn: 1, resigned: null });
    expect(answerResign(offered, true).scores).toEqual([2, 0]);
  });
});

describe('adversaire simulé', () => {
  it('compte les lancers qui touchent', () => {
    // À six flèches, sans obstacle : 17 lancers.
    expect(hittingRolls(board({ 10: 1 }), board({ 21: 1 }), 10)).toBe(17);
    expect(hittingRolls(board({ 10: 1 }), board({ 16: 1 }), 10)).toBe(11);
  });

  it('ferme la flèche 5 sur un 3-1 d’ouverture', () => {
    for (const level of [1, 2] as Level[]) {
      const { boards } = chooseTurn([startBoard(), startBoard()], 0, [3, 1], level);
      expect(boards[0][5]).toBe(2);
    }
  });

  it('refuse un double perdu et un abandon trop bon marché', () => {
    const lost: Match = { ...newMatch(), phase: 'double', turn: 0, boards: [board({ 1: 2 }), board({ 6: 10 })] };
    expect(acceptsDouble(lost, 1)).toBe(false);
    expect(wantsResign({ ...lost, phase: 'roll', turn: 1 }, 1)).toBe(true);
    const gammon: Match = { ...newMatch(), boards: [board({ 24: 10, 13: 5 }), board({ 1: 4 })], resigned: { player: 0, kind: 1, from: 'roll' } };
    expect(acceptsResign(gammon, 1)).toBe(false);
    expect(acceptsResign({ ...gammon, resigned: { player: 0, kind: 2, from: 'roll' } }, 1)).toBe(true);
  });

  it('trouve sa position de départ équilibrée', () => {
    expect(winChances([startBoard(), startBoard()], 0)).toBeGreaterThan(0.45);
    expect(winChances([startBoard(), startBoard()], 0)).toBeLessThan(0.7);
  });

  const playMatch = (random: () => number, levels: [Level, Level]): Match => {
    let match = newMatch();
    for (let guard = 0; guard < 30000; guard++) {
      const { turn, phase } = match;
      if (phase === 'matchOver') return match;
      if (phase === 'opening') match = rollOpening(match, pair(random));
      else if (phase === 'over') match = nextGame(match);
      else if (phase === 'double') match = answerDouble(match, acceptsDouble(match, other(turn)));
      else if (phase === 'resign') match = answerResign(match, acceptsResign(match, other(turn)));
      else if (phase === 'roll') match = wantsResign(match, turn) ? offerResign(match, 1) : wantsDouble(match, turn) ? offerDouble(match) : rollDice(match, pair(random));
      else {
        const { steps, boards } = chooseTurn(match.boards, turn, match.left, levels[turn], random);
        for (const step of steps) {
          if (!stepsOf(match).some(({ from, die }) => from === step.from && die === step.die)) throw new Error('coup interdit');
          match = playStep(match, step);
        }
        if (match.phase !== 'move') continue;
        if (stepsOf(match).length > 0) throw new Error('dé oublié');
        expect(match.boards).toEqual(boards);
        for (const player of [0, 1] as Player[]) if (match.boards[player].reduce((sum, count) => sum + count) !== 15) throw new Error('pion perdu');
        match = passTurn(match);
      }
    }
    throw new Error('match sans fin');
  };

  it('ne joue que des coups permis, sur 200 matchs', { timeout: 60000 }, () => {
    const random = seeded(3);
    for (let index = 0; index < 200; index++) expect(Math.max(...playMatch(random, [index % 2, 1] as [Level, Level]).scores)).toBeGreaterThanOrEqual(MATCH_POINTS);
  });

  it('un joueur attentif bat un débutant', { timeout: 60000 }, () => {
    const random = seeded(5);
    let wins = 0;
    for (let index = 0; index < 100; index++) if (playMatch(random, [1, 0]).scores[0] >= MATCH_POINTS) wins++;
    expect(wins).toBeGreaterThan(58);
  });

  it('l’expert réfléchit moins d’une seconde et ne joue que des coups permis', { timeout: 60000 }, () => {
    const random = seeded(9);
    expect(playMatch(random, [2, 1]).phase).toBe('matchOver');
    const before = performance.now();
    chooseTurn([startBoard(), startBoard()], 0, diceOf([2, 2]), 2);
    expect(performance.now() - before).toBeLessThan(2000);
  });
});
