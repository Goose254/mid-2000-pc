/** Les fenêtres de Zicamp s'aimantent : la liste et l'égaliseur se collent au lecteur, puis le suivent. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Distance à laquelle un bord en attire un autre. */
const REACH = 12;

const overlap = (from: number, length: number, other: number, otherLength: number, margin = 0): boolean =>
  from <= other + otherLength + margin && other <= from + length + margin;

/** La plus proche des places possibles, ou `value` si aucune n'est à portée. */
const pull = (value: number, places: number[]): number => {
  const nearest = places.reduce((best, place) => (Math.abs(place - value) < Math.abs(best - value) ? place : best), Infinity);
  return Math.abs(nearest - value) <= REACH ? nearest : value;
};

/** Colle une fenêtre au bord des autres, et à celui de l'écran, quand elle passe tout près. */
export const snap = (moved: Box, others: Box[], screen: { width: number; height: number }): { x: number; y: number } => {
  const columns = [0, screen.width - moved.width];
  const rows = [0, screen.height - moved.height];
  for (const { x, y, width, height } of others) {
    if (overlap(moved.y, moved.height, y, height, REACH)) columns.push(x - moved.width, x + width, x, x + width - moved.width);
    if (overlap(moved.x, moved.width, x, width, REACH)) rows.push(y - moved.height, y + height, y, y + height - moved.height);
  }
  return { x: pull(moved.x, columns), y: pull(moved.y, rows) };
};

/** Deux fenêtres qui se touchent par un bord. */
const touches = (one: Box, other: Box): boolean => {
  const meets = (edge: number, otherEdge: number) => Math.abs(edge - otherEdge) <= 1;
  const isBeside = meets(one.x + one.width, other.x) || meets(other.x + other.width, one.x);
  const isAbove = meets(one.y + one.height, other.y) || meets(other.y + other.height, one.y);
  return (isBeside && overlap(one.y, one.height, other.y, other.height)) || (isAbove && overlap(one.x, one.width, other.x, other.width));
};

/** Celles qui suivent `main` : collées à elle, ou collées à une autre qui l'est. */
export const followers = (main: Box, others: Record<string, Box>): string[] => {
  const found: string[] = [];
  const queue = [main];
  while (queue.length > 0) {
    const box = queue.shift()!;
    for (const [id, other] of Object.entries(others)) {
      if (found.includes(id) || !touches(box, other)) continue;
      found.push(id);
      queue.push(other);
    }
  }
  return found;
};

/** Où va une fenêtre collée quand l'habillage change la taille du lecteur. */
export const pushed = (box: Box, before: Box, after: { width: number; height: number }): { x: number; y: number } => ({
  x: box.x + (box.x >= before.x + before.width - 1 ? after.width - before.width : 0),
  y: box.y + (box.y >= before.y + before.height - 1 ? after.height - before.height : 0),
});
