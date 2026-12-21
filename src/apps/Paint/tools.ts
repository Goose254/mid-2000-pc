/** Outils de Paint, dans l'ordre de la boîte à outils de Windows XP. */
import type { Nib } from './shapes';

export type Tool =
  | 'freeSelect'
  | 'select'
  | 'eraser'
  | 'fill'
  | 'pickColor'
  | 'magnifier'
  | 'pencil'
  | 'brush'
  | 'airbrush'
  | 'text'
  | 'line'
  | 'curve'
  | 'rectangle'
  | 'polygon'
  | 'ellipse'
  | 'roundedRectangle';

export const TOOLS: Tool[] = [
  'freeSelect',
  'select',
  'eraser',
  'fill',
  'pickColor',
  'magnifier',
  'pencil',
  'brush',
  'airbrush',
  'text',
  'line',
  'curve',
  'rectangle',
  'polygon',
  'ellipse',
  'roundedRectangle',
];

export type ShapeMode = 'outline' | 'both' | 'fill';

/** Réglages montrés sous la boîte à outils. */
export interface ToolSettings {
  brush: Nib;
  eraserSize: number;
  spraySize: number;
  lineWidth: number;
  shapeMode: ShapeMode;
}

export const DEFAULT_SETTINGS: ToolSettings = {
  brush: { shape: 'round', size: 4 },
  eraserSize: 8,
  spraySize: 9,
  lineWidth: 1,
  shapeMode: 'outline',
};

export const BRUSHES: Nib[] = [
  { shape: 'round', size: 7 },
  { shape: 'round', size: 4 },
  { shape: 'round', size: 1 },
  { shape: 'square', size: 8 },
  { shape: 'square', size: 5 },
  { shape: 'square', size: 2 },
  { shape: 'slash', size: 8 },
  { shape: 'slash', size: 5 },
  { shape: 'slash', size: 2 },
  { shape: 'backslash', size: 8 },
  { shape: 'backslash', size: 5 },
  { shape: 'backslash', size: 2 },
];

export const ERASER_SIZES = [4, 6, 8, 10];
export const SPRAY_SIZES = [9, 16, 24];
export const LINE_WIDTHS = [1, 2, 3, 4, 5];
export const SHAPE_MODES: ShapeMode[] = ['outline', 'both', 'fill'];
export const ZOOMS = [1, 2, 6, 8];

/** Les 28 couleurs de départ : une rangée foncée, une rangée claire. */
export const PALETTE = [
  '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080',
  '#800080', '#808040', '#004040', '#0080ff', '#004080', '#4000ff', '#804000',
  '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff',
  '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040',
];
