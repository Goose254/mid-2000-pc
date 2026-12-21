/** Grille des icônes du bureau : fonctions pures, sans React. */

export const CELL_WIDTH = 94;
export const CELL_HEIGHT = 80;

export interface Cell {
  col: number;
  row: number;
}

export interface GridBounds {
  cols: number;
  rows: number;
}

/** Case de chaque icône, par identifiant. */
export type IconLayout = Record<string, Cell>;

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

const cellKey = ({ col, row }: Cell): string => `${col}:${row}`;

export const getGridBounds = (width: number, height: number): GridBounds => ({
  cols: Math.max(1, Math.floor(width / CELL_WIDTH)),
  rows: Math.max(1, Math.floor(height / CELL_HEIGHT)),
});

export const clampCell = (cell: Cell, bounds: GridBounds): Cell => ({
  col: clamp(cell.col, 0, bounds.cols - 1),
  row: clamp(cell.row, 0, bounds.rows - 1),
});

export const cellAt = (x: number, y: number, bounds: GridBounds): Cell =>
  clampCell({ col: Math.floor(x / CELL_WIDTH), row: Math.floor(y / CELL_HEIGHT) }, bounds);

/** Case libre la plus proche de `target` ; la dernière case si la grille est pleine. */
const nearestFreeCell = (target: Cell, taken: Set<string>, bounds: GridBounds): Cell => {
  let best: Cell | null = null;
  let bestDistance = Infinity;
  for (let col = 0; col < bounds.cols; col += 1) {
    for (let row = 0; row < bounds.rows; row += 1) {
      const distance = Math.hypot(col - target.col, row - target.row);
      if (distance < bestDistance && !taken.has(cellKey({ col, row }))) {
        best = { col, row };
        bestDistance = distance;
      }
    }
  }
  return best ?? { col: bounds.cols - 1, row: bounds.rows - 1 };
};

/** Range les icônes dans l'ordre donné, de haut en bas puis de gauche à droite. */
export const arrangeInOrder = (ids: string[], bounds: GridBounds): IconLayout =>
  Object.fromEntries(
    ids.map((id, index) => [
      id,
      { col: Math.min(Math.floor(index / bounds.rows), bounds.cols - 1), row: index % bounds.rows },
    ])
  );

/** Icônes triées comme on lit la grille : colonne par colonne. */
export const readingOrder = (ids: string[], layout: IconLayout): string[] =>
  [...ids].sort((a, b) => layout[a].col - layout[b].col || layout[a].row - layout[b].row);

/**
 * Place chaque icône : celles dont la position est connue d'abord, ramenées
 * dans la grille si l'écran a rétréci, puis les nouvelles dans les cases libres.
 */
export const layoutIcons = (ids: string[], known: IconLayout, bounds: GridBounds): IconLayout => {
  const taken = new Set<string>();
  const layout: IconLayout = {};
  const place = (id: string, target: Cell) => {
    const cell = nearestFreeCell(target, taken, bounds);
    taken.add(cellKey(cell));
    layout[id] = cell;
  };

  for (const id of ids) if (known[id]) place(id, clampCell(known[id], bounds));
  for (const id of ids) {
    if (known[id]) continue;
    // Première case libre dans le sens de lecture.
    let index = 0;
    const last = bounds.cols * bounds.rows - 1;
    const cellOf = (n: number): Cell => ({ col: Math.floor(n / bounds.rows), row: n % bounds.rows });
    while (index < last && taken.has(cellKey(cellOf(index)))) index += 1;
    place(id, cellOf(index));
  }
  return layout;
};

/**
 * Déplace un groupe d'icônes d'un même nombre de cases. Une icône seule posée
 * sur une autre échange sa place avec elle ; un groupe prend les cases libres
 * les plus proches.
 */
export const moveIcons = (layout: IconLayout, moved: string[], delta: Cell, bounds: GridBounds): IconLayout => {
  const next = { ...layout };
  const targetOf = (id: string): Cell =>
    clampCell({ col: layout[id].col + delta.col, row: layout[id].row + delta.row }, bounds);

  if (moved.length === 1) {
    const [id] = moved;
    const target = targetOf(id);
    const occupant = Object.keys(layout).find((other) => other !== id && cellKey(layout[other]) === cellKey(target));
    if (occupant) next[occupant] = layout[id];
    next[id] = target;
    return next;
  }

  const taken = new Set(
    Object.keys(layout)
      .filter((id) => !moved.includes(id))
      .map((id) => cellKey(layout[id]))
  );
  for (const id of moved) {
    next[id] = nearestFreeCell(targetOf(id), taken, bounds);
    taken.add(cellKey(next[id]));
  }
  return next;
};

/** Icône voisine dans la direction d'une flèche du clavier, ou `null`. */
export const neighbourIcon = (
  from: string,
  key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight',
  layout: IconLayout
): string | null => {
  const origin = layout[from];
  let best: string | null = null;
  let bestScore = Infinity;
  for (const [id, cell] of Object.entries(layout)) {
    const col = cell.col - origin.col;
    const row = cell.row - origin.row;
    const [ahead, aside] = {
      ArrowUp: [-row, col],
      ArrowDown: [row, col],
      ArrowLeft: [-col, row],
      ArrowRight: [col, row],
    }[key];
    // Dans l'axe de préférence, sinon au plus près.
    const score = ahead + Math.abs(aside) * 10;
    if (ahead > 0 && score < bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best;
};
