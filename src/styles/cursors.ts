export type PointerScheme = 'windows' | 'black' | 'large' | 'largeBlack';

const ARROW = '<path d="M1.500 1.500v17l4-3.700 2.700 6.500 3-1.200-2.700-6.500h5.500z"/>';
const RESIZE = '<path d="M1.500 9.500l5-5v3.500h7V4.500l5 5-5 5V11h-7v3.500z"/>';
const turned = (angle: number) => `<g transform="rotate(${angle} 10 9.500)">${RESIZE}</g>`;
const GLASS = '<path d="M4 1.500h12v3l-4.500 5.500 4.500 5.500v3H4v-3L8.500 10 4 4.500z"/>';

/** Dessin de chaque pointeur dans un carré de 24 et point actif. */
const SHAPES: Record<string, { draw: string; hot: [number, number] }> = {
  default: { draw: ARROW, hot: [1, 1] },
  pointer: {
    draw: '<path d="M8 1.500q1.700 0 1.700 1.700V9l6 1.300q2.500.7 2.500 3v2.200q0 3-1.700 5.500H8Q4 16.500 2.200 13.500q-.7-2 1.300-2.300 1.300.3 2.800 2V3.200q0-1.700 1.700-1.700z"/>',
    hot: [8, 1],
  },
  wait: { draw: GLASS, hot: [10, 10] },
  progress: { draw: `${ARROW}<g transform="translate(12 7) scale(.6)">${GLASS}</g>`, hot: [1, 1] },
  help: { draw: `${ARROW}<path d="M15 5.500q0-3.500 3-3.500t3 3q0 1.800-1.700 2.700V10h-2V6.800q1.700-.6 1.700-1.800 0-1.300-1-1.300t-1.200 1.800zM17.300 11.200h2v2h-2z"/>`, hot: [1, 1] },
  move: { draw: '<path d="M10 .8l3.500 4H11v4.200h4.200V6.500l4 3.500-4 3.500V11H11v4.200h2.500l-3.500 4-3.500-4H9V11H4.800v2.500l-4-3.500 4-3.500V9H9V4.800H6.500z"/>', hot: [10, 10] },
  'not-allowed': { draw: '<path fill-rule="evenodd" d="M10 1.500a8.500 8.500 0 100 17 8.500 8.500 0 000-17zM4.500 10A5.500 5.500 0 017 5.400l7.600 7.600A5.500 5.500 0 014.500 10zm11 0q0 1-.3 1.900L8.100 4.800A5.500 5.500 0 0115.500 10z"/>', hot: [10, 10] },
  'ew-resize': { draw: RESIZE, hot: [10, 9] },
  'ns-resize': { draw: turned(90), hot: [10, 9] },
  'nwse-resize': { draw: turned(45), hot: [10, 9] },
  'nesw-resize': { draw: turned(-45), hot: [10, 9] },
};

export const POINTER_SCHEMES: PointerScheme[] = ['windows', 'black', 'large', 'largeBlack'];
export const POINTER_NAMES = Object.keys(SHAPES);

/** Image d'un pointeur redessiné ; `null` pour ceux de Windows, qui sont des fichiers. */
export const pointerImage = (scheme: PointerScheme, name: string): string | null => {
  if (scheme === 'windows') return null;
  const isBlack = scheme === 'black' || scheme === 'largeBlack';
  const size = scheme === 'black' ? 24 : 44;
  const [fill, stroke] = isBlack ? ['#000', '#fff'] : ['#fff', '#000'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${stroke}" stroke-width="1.200" stroke-linejoin="round">${SHAPES[name].draw}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

/** Remplace les pointeurs de toute l'interface. */
export const applyPointerScheme = (scheme: PointerScheme): void => {
  const { style } = document.documentElement;
  const scale = scheme === 'black' ? 1 : 44 / 24;
  for (const [name, { hot }] of Object.entries(SHAPES)) {
    const image = pointerImage(scheme, name);
    if (image) style.setProperty(`--cursor-${name}`, `url("${image}") ${hot.map((value) => Math.round(value * scale)).join(' ')}, ${name}`);
    else style.removeProperty(`--cursor-${name}`);
  }
};
