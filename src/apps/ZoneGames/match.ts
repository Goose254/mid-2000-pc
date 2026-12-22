/** Déroulement d'un match de Backgammon : jet de départ, tours, videau, abandon et points. Le joueur 0 est l'utilisateur. */
import { applyStep, Boards, CHECKERS, diceOf, isHit, legalSteps, OFF, other, Player, startBoard, Step, winKind, without } from './backgammon';

/** L'exemple de l'aide de Windows XP : un match en cinq points. */
export const MATCH_POINTS = 5;
const MAX_CUBE = 64;

export interface Match {
  /**
   * `opening` : chacun lance un dé ; `roll` : au joueur de doubler ou de lancer ; `move` : il joue ses dés ;
   * `double` et `resign` : l'autre doit répondre ; `over` et `matchOver` : la partie, ou le match, est finie.
   */
  phase: 'opening' | 'roll' | 'move' | 'double' | 'resign' | 'over' | 'matchOver';
  boards: Boards;
  turn: Player;
  /** Dés du jet de départ, un par joueur. */
  opening: readonly [number, number] | null;
  roll: readonly [number, number] | null;
  /** Dés qui restent à jouer. */
  left: number[];
  cube: number;
  /** Seul le propriétaire du videau peut le redoubler ; au centre, il est à tous. */
  cubeOwner: Player | null;
  scores: readonly [number, number];
  /** Partie de Crawford : le joueur mené ne peut pas doubler. */
  crawford: 'before' | 'now' | 'after';
  resigned: { player: Player; kind: 1 | 2 | 3; from: 'roll' | 'move' } | null;
  result: { winner: Player; points: number } | null;
}

export const newMatch = (): Match => ({
  phase: 'opening',
  boards: [startBoard(), startBoard()],
  turn: 0,
  opening: null,
  roll: null,
  left: [],
  cube: 1,
  cubeOwner: null,
  scores: [0, 0],
  crawford: 'before',
  resigned: null,
  result: null,
});

/** Jet de départ : le plus gros commence, avec les deux dés ; une égalité se relance. */
export const rollOpening = (match: Match, dice: readonly [number, number]): Match => {
  if (dice[0] === dice[1]) return { ...match, opening: dice };
  return { ...match, opening: dice, phase: 'move', turn: dice[0] > dice[1] ? 0 : 1, roll: dice, left: diceOf(dice) };
};

export const rollDice = (match: Match, dice: readonly [number, number]): Match => ({ ...match, phase: 'move', roll: dice, left: diceOf(dice) });

export const stepsOf = (match: Match): Step[] => (match.phase === 'move' ? legalSteps(match.boards, match.turn, match.left) : []);

const win = (match: Match, winner: Player, points: number): Match => {
  const scores: [number, number] = [match.scores[0], match.scores[1]];
  scores[winner] += points;
  return { ...match, scores, result: { winner, points }, resigned: null, phase: scores[winner] >= MATCH_POINTS ? 'matchOver' : 'over' };
};

export const passTurn = (match: Match): Match => ({ ...match, phase: 'roll', turn: other(match.turn), roll: null, left: [] });

/** Joue un pas. Le tour ne passe pas ici : l'affichage montre d'abord les dés joués. */
export const playStep = (match: Match, step: Step): Match => {
  const boards = applyStep(match.boards, match.turn, step);
  const next = { ...match, boards, left: without(match.left, step.die) };
  return boards[match.turn][OFF] === CHECKERS ? win(next, match.turn, match.cube * winKind(boards[other(match.turn)])) : next;
};

export const stepHits = (match: Match, step: Step): boolean => isHit(match.boards, match.turn, step);

export const canDouble = (match: Match, player: Player): boolean => {
  if (match.phase !== 'roll' || match.turn !== player || match.cube >= MAX_CUBE) return false;
  if (match.cubeOwner !== null && match.cubeOwner !== player) return false;
  return match.crawford !== 'now' || match.scores[player] === MATCH_POINTS - 1;
};

export const offerDouble = (match: Match): Match => ({ ...match, phase: 'double' });

export const answerDouble = (match: Match, accepts: boolean): Match =>
  accepts ? { ...match, phase: 'roll', cube: match.cube * 2, cubeOwner: other(match.turn) } : win(match, match.turn, match.cube);

/** On n'abandonne qu'à son tour, dés lancés ou non. */
export const canResign = (match: Match, player: Player): boolean => match.turn === player && (match.phase === 'roll' || match.phase === 'move');

export const offerResign = (match: Match, kind: 1 | 2 | 3): Match =>
  match.phase === 'roll' || match.phase === 'move' ? { ...match, phase: 'resign', resigned: { player: match.turn, kind, from: match.phase } } : match;

export const answerResign = (match: Match, accepts: boolean): Match => {
  if (!match.resigned) return match;
  const { player, kind, from } = match.resigned;
  return accepts ? win(match, other(player), match.cube * kind) : { ...match, phase: from, resigned: null };
};

/** Partie suivante du match, ou un nouveau match si celui-ci est fini. */
export const nextGame = (match: Match): Match => {
  if (match.phase === 'matchOver') return newMatch();
  const isCrawford = match.crawford === 'before' && match.scores.includes(MATCH_POINTS - 1);
  return { ...newMatch(), scores: match.scores, crawford: isCrawford ? 'now' : match.crawford === 'before' ? 'before' : 'after' };
};

