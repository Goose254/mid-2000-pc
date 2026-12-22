/** Mise en page et découpage en pages, communs à tous les programmes qui impriment. */
import { createSettingsStore } from '@/common/stores/settingsStore';

/** Largeur et hauteur, en millimètres. */
export const PAPERS = {
  a4: [210, 297],
  a5: [148, 210],
  a3: [297, 420],
  letter: [215.9, 279.4],
  legal: [215.9, 355.6],
} as const;
export type Paper = keyof typeof PAPERS;

export interface PageSetup {
  paper: Paper;
  isLandscape: boolean;
  /** Marges, en millimètres. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** En-tête et pied de page du Bloc-notes, avec leurs codes (`&f`, `&p`…). */
  header: string;
  footer: string;
}

export const usePageStore = createSettingsStore<PageSetup>('mid-2000-pc-page-v1', {
  paper: 'a4',
  isLandscape: false,
  left: 20,
  right: 20,
  top: 25,
  bottom: 25,
  header: '&f',
  footer: 'Page &p',
});

/** 96 points par pouce, comme l'écran. */
const PX_PER_MM = 96 / 25.4;
const px = (millimetres: number): number => Math.round(millimetres * PX_PER_MM);

export interface PageBox {
  width: number;
  height: number;
  /** Zone imprimée. */
  x: number;
  y: number;
  innerWidth: number;
  innerHeight: number;
}

export const pageBox = ({ paper, isLandscape, left, right, top, bottom }: PageSetup): PageBox => {
  const [short, long] = PAPERS[paper];
  const [width, height] = isLandscape ? [px(long), px(short)] : [px(short), px(long)];
  return {
    width,
    height,
    x: px(left),
    y: px(top),
    // Des marges qui se touchent laissent au moins une bande où écrire.
    innerWidth: Math.max(40, width - px(left) - px(right)),
    innerHeight: Math.max(40, height - px(top) - px(bottom)),
  };
};

/** Marges acceptables pour ce papier. */
export const isValidSetup = (setup: PageSetup): boolean => {
  const [short, long] = PAPERS[setup.paper];
  const [width, height] = setup.isLandscape ? [long, short] : [short, long];
  const margins = [setup.left, setup.right, setup.top, setup.bottom];
  return margins.every((margin) => Number.isFinite(margin) && margin >= 0) && setup.left + setup.right < width - 10 && setup.top + setup.bottom < height - 10;
};

export interface HeaderParts {
  left: string;
  center: string;
  right: string;
}

/** En-tête du Bloc-notes : `&f` fichier, `&p` page, `&d` date, `&t` heure, `&l` `&c` `&r` pour l'alignement, `&&` pour « & ». */
export const expandHeader = (template: string, values: { file: string; page: number; date: string; time: string }): HeaderParts => {
  const parts: HeaderParts = { left: '', center: '', right: '' };
  let side: keyof HeaderParts = 'center';
  for (let index = 0; index < template.length; index++) {
    const code = template[index] === '&' ? template[index + 1]?.toLowerCase() : undefined;
    if (code === undefined) {
      parts[side] += template[index];
      continue;
    }
    index++;
    if (code === 'l') side = 'left';
    else if (code === 'c') side = 'center';
    else if (code === 'r') side = 'right';
    else parts[side] += { f: values.file, p: String(values.page), d: values.date, t: values.time, '&': '&' }[code] ?? '';
  }
  return parts;
};

/** Numéros demandés (« 1-3,5 »), dans l'ordre et sans doublon ; `null` si l'écriture est fausse. */
export const parseRange = (text: string, last: number): number[] | null => {
  const pages = new Set<number>();
  for (const part of text.split(/[,;]/)) {
    const [, from, to = from] = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/) ?? [];
    if (from === undefined || Number(from) < 1 || Number(to) < Number(from)) return null;
    for (let page = Number(from); page <= Math.min(Number(to), last); page++) pages.add(page);
  }
  return pages.size > 0 ? [...pages].sort((a, b) => a - b) : null;
};
