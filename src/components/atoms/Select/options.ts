import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  /** Icône de 16 pixels devant le texte. */
  icon?: string;
  /** Pastille de couleur devant le texte. */
  swatch?: string;
  /** Retrait dans la liste ouverte, comme l'arborescence de « Regarder dans ». */
  depth: number;
}

interface OptionProps {
  value?: string | number;
  children?: ReactNode;
  'data-icon'?: string;
  'data-swatch'?: string;
  'data-depth'?: number;
}

const textOf = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) => (isValidElement<{ children?: ReactNode }>(child) ? textOf(child.props.children) : String(child)))
    .join('');

/** Lit les `<option>` passées à une liste, fragments et tableaux compris. */
export const readOptions = (children: ReactNode): SelectOption[] =>
  Children.toArray(children).flatMap((child) => {
    if (!isValidElement<OptionProps>(child)) return [];
    if (child.type === Fragment) return readOptions(child.props.children);
    const label = textOf(child.props.children);
    return [
      {
        value: String(child.props.value ?? label),
        label,
        icon: child.props['data-icon'],
        swatch: child.props['data-swatch'],
        depth: child.props['data-depth'] ?? 0,
      },
    ];
  });

const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/**
 * Rang de l'option que désigne une frappe : la même lettre répétée passe d'une
 * option à la suivante, plusieurs lettres précisent la recherche.
 */
export const findTyped = (options: SelectOption[], typed: string, current: number): number => {
  const text = fold(typed);
  const isRepeated = [...text].every((char) => char === text[0]);
  const wanted = isRepeated ? text[0] : text;
  const start = isRepeated ? current + 1 : Math.max(current, 0);
  for (let step = 0; step < options.length; step++) {
    const index = (start + step) % options.length;
    if (fold(options[index].label).startsWith(wanted)) return index;
  }
  return -1;
};

/** Rang visé par une touche de déplacement, ou null si ce n'en est pas une. */
export const moveByKey = (key: string, index: number, count: number, page: number): number | null => {
  const target = {
    ArrowDown: index + 1,
    ArrowRight: index + 1,
    ArrowUp: index - 1,
    ArrowLeft: index - 1,
    PageDown: index + page,
    PageUp: index - page,
    Home: 0,
    End: count - 1,
  }[key];
  return target === undefined ? null : Math.max(0, Math.min(count - 1, target));
};
