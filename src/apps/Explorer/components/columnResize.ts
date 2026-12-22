/** Largeur des colonnes de la vue Détails, tirées par leur bord droit. */
import type { SortKey } from '../items';

export type ColumnWidths = Partial<Record<SortKey, number>>;

export const MIN_COLUMN_WIDTH = 30;
/** Marges d'une cellule, à ajouter à son contenu. */
const CELL_PADDING = 20;

const cellsOf = (table: HTMLTableElement, index: number): HTMLElement[] =>
  [...table.rows].filter((row) => row.cells.length > 1 || index === 0).flatMap((row) => row.cells[index] ?? []);

/** Largeurs affichées, avant que l'une d'elles ne change. */
export const measureColumns = (table: HTMLTableElement, columns: SortKey[]): ColumnWidths =>
  Object.fromEntries(columns.map((column, index) => [column, table.rows[0].cells[index].offsetWidth]));

/** Largeur qui montre le plus long contenu d'une colonne, comme un double-clic sur son bord. */
export const fittingWidth = (table: HTMLTableElement, index: number): number => {
  const range = document.createRange();
  const widths = cellsOf(table, index)
    .filter((cell) => !(cell as HTMLTableCellElement).colSpan || (cell as HTMLTableCellElement).colSpan === 1)
    .map((cell) => {
      range.selectNodeContents(cell);
      // Le bord à tirer occupe la droite de l'en-tête : il ne compte pas.
      const edge = cell.querySelector('[data-column-edge]');
      if (edge) range.setEndBefore(edge);
      return range.getBoundingClientRect().width;
    });
  return Math.max(MIN_COLUMN_WIDTH, Math.ceil(Math.max(...widths)) + CELL_PADDING);
};

/** Suit la souris depuis `event` jusqu'au relâchement. */
export const dragColumn = (event: React.PointerEvent, startWidth: number, onChange: (width: number) => void): void => {
  const startX = event.clientX;
  const move = (current: PointerEvent) => onChange(Math.max(MIN_COLUMN_WIDTH, startWidth + current.clientX - startX));
  const stop = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
};
