/** Position de chaque carte sur le tapis. */
import { CARD_HEIGHT, CARD_WIDTH } from './cardArt';
import type { Card, Game, Pile } from './game';

const TOP = 6;
const TABLEAU_TOP = TOP + CARD_HEIGHT + 10;
const DOWN_STEP = 3;
const UP_STEP = 15;

export interface PlacedCard {
  card: Card;
  x: number;
  y: number;
  isUp: boolean;
  pile: Pile | { kind: 'stock' };
  /** Nombre de cartes emportées en la saisissant ; 0 si elle n'est pas jouable. */
  count: number;
}

export interface Slot {
  pile: Pile | { kind: 'stock' };
  x: number;
  y: number;
}

export interface Table {
  /** Échelle des cartes, réduite quand la fenêtre est trop étroite. */
  scale: number;
  width: number;
  slots: Slot[];
  cards: PlacedCard[];
}

/** `width` et `height` en pixels ; les positions rendues sont à l'échelle 1. */
export const layoutTable = (game: Game, width: number, height: number): Table => {
  const scale = Math.min(1, width / (7 * CARD_WIDTH + 8 * 5));
  const innerWidth = width / scale;
  const gap = (innerWidth - 7 * CARD_WIDTH) / 8;
  const columnX = (index: number) => Math.round(gap + index * (CARD_WIDTH + gap));
  const slots: Slot[] = [{ pile: { kind: 'stock' }, x: columnX(0), y: TOP }];
  const cards: PlacedCard[] = [];

  // Le paquet a de l'épaisseur : une tranche toutes les dix cartes.
  game.stock.forEach((card, index) => {
    const depth = Math.floor(index / 10) * 2;
    cards.push({ card, x: columnX(0) + depth, y: TOP + depth / 2, isUp: false, pile: { kind: 'stock' }, count: 0 });
  });

  const fanStart = game.waste.length - Math.max(1, game.fanned);
  game.waste.forEach((card, index) => {
    const depth = Math.floor(Math.min(index, fanStart) / 10) * 2;
    const fan = Math.max(0, index - fanStart);
    const isLast = index === game.waste.length - 1;
    cards.push({ card, x: columnX(1) + depth + fan * 14, y: TOP + depth / 2 + fan, isUp: true, pile: { kind: 'waste' }, count: isLast ? 1 : 0 });
  });

  game.foundations.forEach((pileCards, index) => {
    const slot: Slot = { pile: { kind: 'foundation', index }, x: columnX(index + 3), y: TOP };
    slots.push(slot);
    pileCards.forEach((card, position) =>
      cards.push({ ...slot, card, isUp: true, count: position === pileCards.length - 1 ? 1 : 0 })
    );
  });

  const room = height / scale - TABLEAU_TOP - CARD_HEIGHT - 6;
  game.tableau.forEach(({ down, up }, index) => {
    const slot: Slot = { pile: { kind: 'tableau', index }, x: columnX(index), y: TABLEAU_TOP };
    slots.push(slot);
    // Une longue colonne se resserre pour tenir dans la fenêtre.
    const step = up.length > 1 ? Math.max(8, Math.min(UP_STEP, (room - down.length * DOWN_STEP) / (up.length - 1))) : UP_STEP;
    down.forEach((card, position) => cards.push({ ...slot, y: slot.y + position * DOWN_STEP, card, isUp: false, count: 0 }));
    up.forEach((card, position) =>
      cards.push({ ...slot, y: slot.y + down.length * DOWN_STEP + position * step, card, isUp: true, count: up.length - position })
    );
  });

  return { scale, width: innerWidth, slots, cards };
};

/** Pile que recouvre le plus la carte lâchée en (x, y). */
export const pileAt = (table: Table, x: number, y: number, excluded: Card[]): Pile | null => {
  const areas = new Map<string, { pile: Pile; area: number }>();
  const spots = [...table.slots, ...table.cards.filter(({ card }) => !excluded.includes(card))];
  for (const { pile, x: left, y: top } of spots) {
    if (pile.kind === 'stock' || pile.kind === 'waste') continue;
    const area = Math.max(0, CARD_WIDTH - Math.abs(x - left)) * Math.max(0, CARD_HEIGHT - Math.abs(y - top));
    const key = pile.kind + pile.index;
    if (area > (areas.get(key)?.area ?? 0)) areas.set(key, { pile, area });
  }
  return [...areas.values()].sort((a, b) => b.area - a.area)[0]?.pile ?? null;
};
