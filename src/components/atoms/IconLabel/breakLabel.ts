/** Une ligne de texte et la largeur qu'elle occupe (px). */
export interface LabelLine {
  text: string;
  width: number;
}

const ELLIPSIS = '...';

/** Plus long début de `text` qui tient dans `width` ; au moins un caractère. */
const fitting = (text: string, width: number, measure: (text: string) => number): string => {
  let end = text.length;
  while (end > 1 && measure(text.slice(0, end)) > width) end--;
  return text.slice(0, end);
};

/**
 * Coupe le nom d'une icône en lignes, comme Windows : aux espaces d'abord, au
 * milieu d'un mot trop long sinon, avec des points de suspension quand il
 * dépasse `maxLines`.
 */
export const breakLabel = (label: string, width: number, maxLines: number, measure: (text: string) => number): LabelLine[] => {
  const lines: string[] = [];
  let rest = label.trim();
  while (rest) {
    if (measure(rest) <= width) {
      lines.push(rest);
      break;
    }
    if (lines.length === maxLines - 1) {
      lines.push(fitting(rest, width - measure(ELLIPSIS), measure).trimEnd() + ELLIPSIS);
      break;
    }
    const start = fitting(rest, width, measure);
    const space = rest[start.length] === ' ' ? start.length : start.lastIndexOf(' ');
    const line = space > 0 ? rest.slice(0, space) : start;
    // L'espace reste au bout de la ligne : le texte complet se relit tel quel.
    lines.push(space > 0 ? `${line} ` : line);
    rest = rest.slice(line.length).trimStart();
  }
  return lines.map((text) => ({ text, width: measure(text.trimEnd()) }));
};
