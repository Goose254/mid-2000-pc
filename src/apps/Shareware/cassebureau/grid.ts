/** La vitre en petits carreaux : ce qui est troué, et ce qui ne tient plus à rien. */

/** Côté d'un carreau, en pixels. */
export const CELL = 4;
/** Écart toléré entre le vrai contour et celui qu'on dessine, en carreaux. */
const SMOOTHING = 1.3;

export interface Point {
  x: number;
  y: number;
}

/** Morceau détaché du reste de l'écran. */
export interface Piece {
  /** Son contour, en pixels, dans le sens des aiguilles d'une montre. */
  outline: Point[];
  /** En pixels carrés. */
  area: number;
  center: Point;
}

/** Distance d'un point à un segment. */
const distanceTo = ({ x, y }: Point, from: Point, to: Point): number => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = dx * dx + dy * dy;
  const along = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / length));
  return Math.hypot(x - from.x - along * dx, y - from.y - along * dy);
};

/** Contour allégé (Douglas-Peucker) : les marches d'escalier redeviennent des bords droits. */
const simplify = (points: Point[], tolerance: number): Point[] => {
  if (points.length < 3) return points;
  const [first, last] = [points[0], points[points.length - 1]];
  let farthest = 0;
  let index = 0;
  for (let at = 1; at < points.length - 1; at += 1) {
    const distance = distanceTo(points[at], first, last);
    if (distance > farthest) [farthest, index] = [distance, at];
  }
  return farthest <= tolerance ? [first, last] : [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
};

/** Deux fois l'aire signée d'un contour. */
const signedArea = (points: Point[]): number => points.reduce((total, { x, y }, at) => total + x * points[(at + 1) % points.length].y - points[(at + 1) % points.length].x * y, 0);

export class Grid {
  readonly columns: number;
  readonly rows: number;
  /** 1 : troué. */
  readonly cells: Uint8Array;
  private readonly labels: Int32Array;
  private readonly queue: Int32Array;

  constructor(readonly width: number, readonly height: number) {
    this.columns = Math.ceil(width / CELL);
    this.rows = Math.ceil(height / CELL);
    this.cells = new Uint8Array(this.columns * this.rows);
    this.labels = new Int32Array(this.cells.length);
    this.queue = new Int32Array(this.cells.length);
  }

  /** Part de l'écran qui n'est plus là, de 0 à 1. */
  get broken(): number {
    return this.cells.reduce((total, cell) => total + cell, 0) / this.cells.length;
  }

  /** Hors de l'écran, il n'y a rien non plus. */
  isHole(x: number, y: number): boolean {
    const [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    return column < 0 || row < 0 || column >= this.columns || row >= this.rows || this.cells[row * this.columns + column] === 1;
  }

  disc(center: Point, radius: number, value: 0 | 1 = 1): void {
    this.line(center, center, radius, value);
  }

  /** Trait d'épaisseur `radius` × 2 : assez large pour que rien ne passe entre deux carreaux en diagonale. */
  line(from: Point, to: Point, radius: number, value: 0 | 1 = 1): void {
    const reach = radius + (value ? CELL * 0.4 : 0);
    this.each([from, to], reach, (at, center) => {
      if (distanceTo(center, from, to) <= reach) this.cells[at] = value;
    });
  }

  polygon(points: Point[]): void {
    this.each(points, 0, (at, { x, y }) => {
      let isInside = false;
      points.forEach((one, index) => {
        const other = points[(index + 1) % points.length];
        if (one.y > y !== other.y > y && x < ((other.x - one.x) * (y - one.y)) / (other.y - one.y) + one.x) isInside = !isInside;
      });
      if (isInside) this.cells[at] = 1;
    });
  }

  clear(): void {
    this.cells.fill(0);
  }

  /** Décroche tout ce qui n'est plus relié au plus grand morceau : la place devient un trou. */
  takeLoose(): Piece[] {
    const { cells, labels, columns } = this;
    labels.fill(0);
    const sizes = [0];
    for (let start = 0; start < cells.length; start += 1) {
      if (cells[start] || labels[start]) continue;
      sizes.push(this.flood(start, sizes.length));
    }
    if (sizes.length <= 2) return [];
    const largest = sizes.indexOf(Math.max(...sizes));
    const boxes = sizes.map(() => ({ left: Infinity, top: Infinity, right: -1, bottom: -1, x: 0, y: 0 }));
    for (let at = 0; at < labels.length; at += 1) {
      const label = labels[at];
      if (!label || label === largest) continue;
      const [column, row] = [at % columns, Math.floor(at / columns)];
      const box = boxes[label];
      box.left = Math.min(box.left, column);
      box.right = Math.max(box.right, column);
      box.top = Math.min(box.top, row);
      box.bottom = Math.max(box.bottom, row);
      box.x += column + 0.5;
      box.y += row + 0.5;
      cells[at] = 1;
    }
    return sizes
      .map((size, label) => ({ size, label }))
      .filter(({ size, label }) => size > 0 && label !== largest)
      .map(({ size, label }) => ({
        area: size * CELL * CELL,
        center: { x: (boxes[label].x / size) * CELL, y: (boxes[label].y / size) * CELL },
        outline: this.outline(label, boxes[label]),
      }));
  }

  /** Parcourt les carreaux autour de ces points. */
  private each(points: Point[], reach: number, visit: (at: number, center: Point) => void): void {
    const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
    const [left, right] = [Math.floor((Math.min(...xs) - reach) / CELL), Math.ceil((Math.max(...xs) + reach) / CELL)];
    const [top, bottom] = [Math.floor((Math.min(...ys) - reach) / CELL), Math.ceil((Math.max(...ys) + reach) / CELL)];
    for (let row = Math.max(0, top); row <= Math.min(this.rows - 1, bottom); row += 1)
      for (let column = Math.max(0, left); column <= Math.min(this.columns - 1, right); column += 1) visit(row * this.columns + column, { x: (column + 0.5) * CELL, y: (row + 0.5) * CELL });
  }

  /** Marque tout ce qui touche ce carreau par un côté ; rend le nombre de carreaux. */
  private flood(start: number, label: number): number {
    const { cells, labels, queue, columns } = this;
    let [head, tail] = [0, 1];
    queue[0] = start;
    labels[start] = label;
    while (head < tail) {
      const at = queue[head++];
      const column = at % columns;
      const visit = (next: number) => {
        if (next < 0 || next >= cells.length || cells[next] || labels[next]) return;
        labels[next] = label;
        queue[tail++] = next;
      };
      if (column > 0) visit(at - 1);
      if (column < columns - 1) visit(at + 1);
      visit(at - columns);
      visit(at + columns);
    }
    return tail;
  }

  private outline(label: number, { left, top, right, bottom }: { left: number; top: number; right: number; bottom: number }): Point[] {
    const { labels, columns, rows } = this;
    const isIn = (column: number, row: number) => column >= 0 && row >= 0 && column < columns && row < rows && labels[row * columns + column] === label;
    const stride = columns + 1;
    /** Bords du morceau, chacun parcouru avec le morceau à sa droite. */
    const edges = new Map<number, number[]>();
    const add = (x1: number, y1: number, x2: number, y2: number) => {
      const from = y1 * stride + x1;
      edges.set(from, [...(edges.get(from) ?? []), y2 * stride + x2]);
    };
    for (let row = top; row <= bottom; row += 1)
      for (let column = left; column <= right; column += 1) {
        if (!isIn(column, row)) continue;
        if (!isIn(column, row - 1)) add(column, row, column + 1, row);
        if (!isIn(column + 1, row)) add(column + 1, row, column + 1, row + 1);
        if (!isIn(column, row + 1)) add(column + 1, row + 1, column, row + 1);
        if (!isIn(column - 1, row)) add(column, row + 1, column, row);
      }
    const pointOf = (key: number): Point => ({ x: key % stride, y: Math.floor(key / stride) });
    let best: Point[] = [];
    let bestArea = 0;
    for (const start of [...edges.keys()]) {
      if (!edges.get(start)?.length) continue;
      const loop: Point[] = [];
      let from = start;
      let direction: Point = { x: 1, y: 0 };
      for (let next = edges.get(from); next?.length; next = edges.get(from)) {
        // Là où deux carreaux ne se touchent que par un coin, rester sur le même : tourner à droite.
        const turn = next.findIndex((key) => {
          const to = pointOf(key);
          const here = pointOf(from);
          return to.x - here.x === -direction.y && to.y - here.y === direction.x;
        });
        const [to] = next.splice(Math.max(0, turn), 1);
        const [here, there] = [pointOf(from), pointOf(to)];
        direction = { x: there.x - here.x, y: there.y - here.y };
        loop.push(here);
        from = to;
      }
      const area = signedArea(loop);
      if (area > bestArea) [best, bestArea] = [loop, area];
    }
    const half = Math.floor(best.length / 2);
    const light = [...simplify(best.slice(0, half + 1), SMOOTHING).slice(0, -1), ...simplify([...best.slice(half), best[0]], SMOOTHING).slice(0, -1)];
    return (light.length < 4 ? best : light).map(({ x, y }) => ({ x: x * CELL, y: y * CELL }));
  }
}
