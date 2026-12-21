/** Dispositions de fenêtres du menu de la barre des tâches. */
export type Arrangement = 'cascade' | 'horizontal' | 'vertical';

export interface Placement {
  position: { x: number; y: number };
  size: { width: number; height: number };
}

const CASCADE_STEP = 26;

/**
 * Place `count` fenêtres dans une zone. « Mosaïque horizontale » les empile,
 * « verticale » les met côte à côte ; au-delà de trois, Windows forme une grille.
 */
export const arrangeWindows = (count: number, area: { width: number; height: number }, arrangement: Arrangement): Placement[] => {
  if (count === 0) return [];
  if (arrangement === 'cascade') {
    const size = { width: Math.round(area.width * 0.7), height: Math.round(area.height * 0.72) };
    const steps = Math.max(1, Math.floor((area.height - size.height) / CASCADE_STEP));
    return Array.from({ length: count }, (_, index) => {
      const offset = (index % steps) * CASCADE_STEP;
      return { position: { x: Math.min(offset, area.width - size.width), y: offset }, size };
    });
  }
  const lines = count <= 3 ? 1 : Math.floor(Math.sqrt(count));
  const isStacked = arrangement === 'horizontal';
  // Les dernières lignes reçoivent le reste.
  const perLine = Array.from({ length: lines }, (_, line) => Math.floor((count + line) / lines));
  return perLine.flatMap((inLine, line) =>
    Array.from({ length: inLine }, (_, index) => {
      const across = isStacked ? area.width / lines : area.width / inLine;
      const down = isStacked ? area.height / inLine : area.height / lines;
      const [column, row] = isStacked ? [line, index] : [index, line];
      return {
        position: { x: Math.round(column * across), y: Math.round(row * down) },
        size: { width: Math.floor(across), height: Math.floor(down) },
      };
    })
  );
};
