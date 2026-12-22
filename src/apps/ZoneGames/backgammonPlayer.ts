/** Adversaire simulé du Backgammon : il pèse toutes les positions qu'un lancer permet. */
import { BAR, Board, Boards, diceOf, farthest, legalTurns, OFF, other, pipCount, Player, Turn, winKind } from './backgammon';
import { canDouble, Match, MATCH_POINTS } from './match';
import type { Level } from './zoneSettings';

/** Les 21 lancers différents et leurs chances sur 36. */
const ROLLS = Array.from({ length: 6 }, (_, a) => Array.from({ length: a + 1 }, (__, b) => ({ roll: [a + 1, b + 1] as const, weight: a === b ? 1 : 2 }))).flat();

/** Valeur d'une flèche fermée : la 5, la 4 et la barre (7) d'abord. */
const POINT_VALUE = [0, 0.4, 0.8, 1.6, 2.4, 2.8, 2.2, 2.2, 1.2, 0.8, 0.6, 0.4, 0.4];

/** Lancers, sur 36, qui touchent le pion isolé de la flèche `place`. */
export const hittingRolls = (own: Board, rival: Board, place: number): number => {
  const target = 25 - place;
  const isOpen = (at: number) => at > 0 && own[25 - at] < 2;
  let hits = 0;
  for (const { roll: [a, b], weight } of ROLLS) {
    const reaches = (from: number): boolean => {
      const distance = from - target;
      if (a === b) {
        for (let count = 1; count <= 4; count++) {
          if (distance === a * count) return true;
          if (!isOpen(from - a * count)) return false;
        }
        return false;
      }
      return distance === a || distance === b || (distance === a + b && (isOpen(from - a) || isOpen(from - b)));
    };
    for (let from = target + 1; from <= BAR; from++) {
      if (rival[from] > 0 && reaches(from)) {
        hits += weight;
        break;
      }
    }
  }
  return hits;
};

/** Plus aucun pion ne peut en croiser un autre. */
export const isRace = ([mine, theirs]: Boards): boolean => farthest(mine) + farthest(theirs) < 25;

/** Ce que vaut la place d'un joueur, sans compter la course. */
const structure = (own: Board, rival: Board, danger: number): number => {
  let score = 0;
  let run = 0;
  let longest = 0;
  const rivalBack = farthest(rival);
  const closed = (board: Board) => board.slice(1, 7).filter((count) => count > 1).length;
  const rivalHome = closed(rival);
  for (let place = 1; place <= 24; place++) {
    const count = own[place];
    if (count > 1) {
      run++;
      // Barrer la route ne sert que s'il reste quelqu'un derrière.
      if (rivalBack > 25 - place) longest = Math.max(longest, run);
      score += POINT_VALUE[place] ?? (place >= 20 && place <= 22 ? 1.8 : place > 18 ? 0.8 : 0.3);
      if (count > 3) score -= (count - 3) * 0.5;
    } else run = 0;
    if (count === 1) score -= danger * (hittingRolls(own, rival, place) / 36) * ((25 - place) / 5 + 1 + rivalHome * 1.3);
  }
  if (longest > 3) score += (longest - 3) * 2.5;
  return score - own[BAR] * (1.5 + rivalHome * rivalHome * 0.35);
};

/** Avantage du joueur qui vient de jouer : positif s'il est bien placé. */
export const evaluate = (own: Board, rival: Board): number => {
  if (own[OFF] === 15) return 60 * winKind(rival);
  if (rival[OFF] === 15) return -60 * winKind(own);
  const lead = pipCount(rival) - pipCount(own);
  if (isRace([own, rival])) {
    // En course, seul compte le chemin ; les pions sortis évitent de gaspiller des points.
    const waste = (board: Board) => board[1] * 1.2 + board[2] * 0.6 - board[OFF] * 0.8;
    const total = pipCount(own) + pipCount(rival);
    return (((lead - 4 - waste(own) + waste(rival)) * 14) / (total * 0.12 + 6)) * 1.5;
  }
  return lead / 9 + structure(own, rival, 1) - structure(rival, own, 0.35);
};

/** Chances de gagner la partie, de 0 à 1, pour une valeur de `evaluate`. */
export const chances = (value: number): number => 1 / (1 + Math.exp(-value / 7.5));

const valueFor = (boards: Boards, player: Player): number => evaluate(boards[player], boards[other(player)]);

/** Moyenne des meilleures réponses adverses, un lancer plus loin. */
const lookAhead = (boards: Boards, player: Player): number => {
  if (boards[player][OFF] === 15) return valueFor(boards, player);
  const rival = other(player);
  let sum = 0;
  for (const { roll, weight } of ROLLS) sum += weight * Math.max(...legalTurns(boards, rival, diceOf(roll)).map((turn) => valueFor(turn.boards, rival)));
  return -sum / 36;
};

export const chooseTurn = (boards: Boards, player: Player, dice: number[], level: Level, random: () => number = Math.random): Turn => {
  // Un débutant ne pèse pas aussi juste.
  const noise = () => (level === 0 ? (random() - 0.5) * 8 : 0);
  const ranked = legalTurns(boards, player, dice)
    .map((turn) => ({ turn, value: valueFor(turn.boards, player) + noise() }))
    .sort((a, b) => b.value - a.value);
  if (level < 2 || ranked.length === 1 || isRace(boards)) return ranked[0].turn;
  return ranked
    .slice(0, 5)
    .map(({ turn }) => ({ turn, value: lookAhead(turn.boards, player) }))
    .reduce((best, next) => (next.value > best.value ? next : best)).turn;
};

/** Chances du joueur, à lui de lancer. */
export const winChances = (boards: Boards, player: Player): number => chances(valueFor(boards, player) + (isRace(boards) ? 5 : 3));

/** Le joueur propose de doubler avant de lancer. */
export const wantsDouble = (match: Match, player: Player): boolean => {
  if (!canDouble(match, player) || match.scores[player] + match.cube >= MATCH_POINTS) return false;
  const odds = winChances(match.boards, player);
  // Trop beau pour doubler : mieux vaut jouer le gammon.
  return odds > 0.68 && odds < 0.9;
};

/** On accepte un double tant qu'il reste un peu plus d'une chance sur cinq ; refuser ne sert à rien si c'est perdre le match. */
export const acceptsDouble = (match: Match, player: Player): boolean =>
  match.scores[other(player)] + match.cube >= MATCH_POINTS || 1 - winChances(match.boards, other(player)) > 0.22;

/** Points que le joueur peut encore espérer : on refuse un abandon trop bon marché. */
export const acceptsResign = (match: Match, player: Player): boolean => {
  const { resigned, boards, cube, scores } = match;
  if (!resigned || scores[player] + cube * resigned.kind >= MATCH_POINTS) return true;
  const loser = boards[other(player)];
  if (loser[OFF] > 0) return true;
  // Le perdant a-t-il le temps de rentrer ses pions et d'en sortir un ?
  const turns = pipCount(boards[player]) / 8.2;
  const toSave = loser.reduce((sum, count, place) => sum + count * Math.max(0, place - 6), 0) / 8.2 + 1;
  return resigned.kind >= (turns < toSave ? 2 : 1);
};

/** Une course perdue d'avance s'abandonne, une fois le gammon écarté. */
export const wantsResign = (match: Match, player: Player): boolean =>
  match.phase === 'roll' && match.boards[player][OFF] > 0 && isRace(match.boards) && winChances(match.boards, player) < 0.01;
