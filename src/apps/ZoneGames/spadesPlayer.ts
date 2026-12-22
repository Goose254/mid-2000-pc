/** Joueurs simulés d'Atout Pique : ce qu'ils annoncent et ce qu'ils jouent, d'après ce qu'ils peuvent voir. */
import { Card, suitOf } from '@/apps/Solitaire/game';
import { beats, Bid, DOUBLE_NIL, isNil, legalCards, SPADES, SpadesGame, strength, teamOf, trickWinner } from './spades';
import type { Level } from './zoneSettings';

const SUITS = [0, 1, 2, 3];
const byStrength = (a: Card, b: Card) => strength(a) - strength(b);
const ofSuit = (cards: Card[], suit: number) => cards.filter((card) => suitOf(card) === suit).sort(byStrength);

/** Plis que la main devrait faire. */
export const estimateTricks = (hand: Card[]): number => {
  const spades = ofSuit(hand, SPADES);
  let tricks = Math.max(0, spades.length - 3) * 0.8;
  const has = (cards: Card[], value: number) => cards.some((card) => strength(card) === value);
  if (has(spades, 14)) tricks += 1;
  if (has(spades, 13) && spades.length > 1) tricks += 0.9;
  if (has(spades, 12) && spades.length > 2) tricks += 0.7;
  for (const suit of SUITS.slice(0, 3)) {
    const cards = ofSuit(hand, suit);
    const { length } = cards;
    if (has(cards, 14)) tricks += length > 6 ? 0.6 : 0.95;
    if (has(cards, 13) && length > 1) tricks += length > 5 ? 0.3 : has(cards, 14) ? 0.85 : 0.6;
    if (has(cards, 12) && length > 2 && length < 5) tricks += 0.25;
    // Une couleur courte laisse couper, tant qu'il reste des atouts à y mettre.
    if (length < 2 && spades.length > 1 && spades.length < 5) tricks += length === 0 ? 0.9 : 0.5;
  }
  return tricks;
};

/** Main sans carte dangereuse : aucun gros pique, et de petites cartes sous chaque grosse. */
const isNilHand = (hand: Card[]): boolean => {
  const spades = ofSuit(hand, SPADES);
  if (spades.length > 3 || spades.some((card) => strength(card) > 10)) return false;
  return SUITS.slice(0, 3).every((suit) => {
    const cards = ofSuit(hand, suit);
    return cards.every((card, index) => strength(card) <= 5 + 3 * index || cards.length === 0);
  });
};

export const chooseBid = (game: SpadesGame, level: Level): Bid => {
  const seat = game.turn;
  const team = teamOf(seat);
  const partner = game.bids[(seat + 2) % 4];
  const behind = game.scores[1 - team] - game.scores[team];
  // Loin derrière, avec un partenaire qui annonce gros, le tout pour le tout avant de voir ses cartes.
  if (behind >= 300 && partner !== null && partner >= 5) return DOUBLE_NIL;
  const hand = game.hands[seat];
  if (level > 0 && !isNil(partner) && isNilHand(hand)) return 0;
  // Un débutant annonce à la louche, un pli de trop ou de moins.
  const estimate = estimateTricks(hand) + (level === 0 ? (hand[0] % 3) - 1 : 0);
  let bid = Math.max(1, Math.round(estimate + 0.35));
  const others = game.bids.reduce<number>((sum, value) => sum + Math.max(0, value ?? 0), 0);
  if (!game.bids.some((value, other) => value === null && other !== seat)) bid = Math.min(bid, Math.max(1, 13 - others));
  return Math.min(13, bid);
};

const last = <T>(items: T[]): T => items[items.length - 1];

/** Carte la moins utile, dans la couleur non-atout la plus courte. */
const discard = (cards: Card[]): Card => {
  const plain = cards.filter((card) => suitOf(card) !== SPADES);
  if (plain.length === 0) return [...cards].sort(byStrength)[0];
  const length = (card: Card) => plain.filter((other) => suitOf(other) === suitOf(card)).length;
  return [...plain].sort((a, b) => strength(a) - strength(b) + (length(a) - length(b)) * 0.5)[0];
};

const playNil = (game: SpadesGame, cards: Card[]): Card => {
  const sorted = [...cards].sort(byStrength);
  if (game.trick.length === 0) return sorted[0];
  const best = trickWinner(game.trick).card;
  const losing = sorted.filter((card) => !beats(card, best));
  if (losing.length === 0) return game.trick.length === 3 ? last(sorted) : sorted[0];
  // Se débarrasser de la plus forte qui ne prend pas, les piques d'abord.
  const spades = losing.filter((card) => suitOf(card) === SPADES);
  return last(spades.length > 0 ? spades : losing);
};

export const chooseCard = (game: SpadesGame, level: Level): Card => {
  const seat = game.turn;
  const cards = legalCards(game);
  if (cards.length === 1) return cards[0];
  const sorted = [...cards].sort(byStrength);
  const partner = (seat + 2) % 4;
  const rivals = [(seat + 1) % 4, (seat + 3) % 4];
  const isSafeNil = (player: number) => isNil(game.bids[player]) && game.taken[player] === 0;
  if (isSafeNil(seat)) return playNil(game, cards);

  const pair = [seat, partner];
  const useful = (players: number[]) => players.reduce((sum, player) => sum + (isNil(game.bids[player]) ? 0 : game.taken[player] - (game.bids[player] ?? 0)), 0);
  const tricksLeft = game.hands[seat].length;
  const need = -useful(pair);
  const rivalNeed = -useful(rivals);
  // On veut des plis pour son contrat, ou pour faire chuter celui des autres s'il est encore serré.
  const wants = need > 0 || (level === 2 && rivalNeed > 0 && tricksLeft - rivalNeed <= 2);

  /** Aucune carte plus forte de sa couleur ne reste ailleurs. Un débutant ne compte que les as. */
  const isMaster = (card: Card) => {
    for (let value = strength(card) + 1; value <= 14; value++) {
      const higher = suitOf(card) * 13 + (value === 14 ? 0 : value - 1);
      if (level === 0) return false;
      if (!game.seen.includes(higher) && !game.hands[seat].includes(higher) && !game.trick.some((play) => play.card === higher)) return false;
    }
    return true;
  };
  const isCut = (suit: number) => level === 2 && suit !== SPADES && rivals.some((rival) => game.voids[rival][suit] && !game.voids[rival][SPADES]);

  if (game.trick.length === 0) {
    const plain = sorted.filter((card) => suitOf(card) !== SPADES);
    const target = rivals.find(isSafeNil);
    // Faire tomber le contrat à zéro d'un adversaire : une petite carte d'une couleur qu'il a encore.
    if (target !== undefined && plain.length > 0) return plain.find((card) => !game.voids[target][suitOf(card)]) ?? plain[0];
    if (isSafeNil(partner)) return last(sorted);
    if (!wants) return plain[0] ?? sorted[0];
    const masters = sorted.filter((card) => isMaster(card) && !isCut(suitOf(card)));
    if (masters.length > 0) return masters.find((card) => suitOf(card) !== SPADES) ?? last(masters);
    // Le partenaire coupe : lui donner une petite carte de cette couleur.
    const ruff = plain.find((card) => level === 2 && game.voids[partner][suitOf(card)] && !game.voids[partner][SPADES] && !isCut(suitOf(card)));
    if (ruff !== undefined) return ruff;
    const quiet = plain.filter((card) => strength(card) < 11);
    return quiet[0] ?? plain[0] ?? sorted[0];
  }

  const best = trickWinner(game.trick);
  const isLast = game.trick.length === 3;
  const winning = sorted.filter((card) => beats(card, best.card));
  const losing = sorted.filter((card) => !beats(card, best.card));
  const isFollowing = suitOf(sorted[0]) === suitOf(game.trick[0].card);
  const low = isFollowing ? (losing[0] ?? sorted[0]) : losing.length > 0 ? discard(losing) : sorted[0];

  // Un adversaire à zéro tient le pli : le lui laisser.
  if (rivals.includes(best.seat) && isSafeNil(best.seat) && losing.length > 0) return isFollowing ? last(losing) : discard(losing);
  // Le partenaire à zéro le tient, ou doit encore jouer : prendre à sa place.
  if (isSafeNil(partner) && winning.length > 0 && (best.seat === partner || !game.trick.some((play) => play.seat === partner))) {
    return isLast ? winning[0] : isFollowing ? last(winning) : winning[0];
  }
  if (!wants) {
    // Éviter les paniers : la plus forte carte qui ne prend pas.
    if (losing.length > 0) return isFollowing ? last(losing) : (last(losing.filter((card) => suitOf(card) !== SPADES)) ?? losing[0]);
    return isLast ? last(sorted) : sorted[0];
  }
  if (winning.length === 0) return low;
  if (best.seat === partner && (isLast || isMaster(best.card))) return low;
  if (isLast) return winning[0];
  // En second, une petite carte ; sinon la carte maîtresse, à défaut la plus forte.
  const master = winning.find(isMaster);
  if (master !== undefined && !isCut(suitOf(master))) return master;
  if (!isFollowing) return winning[0];
  if (game.trick.length === 1) return low;
  return best.seat === partner ? low : last(winning);
};
