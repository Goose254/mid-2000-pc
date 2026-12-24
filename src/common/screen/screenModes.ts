import type { ScreenSize } from './virtualScreen';

/** Seize couleurs : la carte VGA de secours, sans pilote. */
export type ColorDepth = 4 | 16 | 32;

/** Résolutions que la carte et l'écran savent afficher. */
const MODES: ScreenSize[] = [
  [800, 600], [1024, 768], [1152, 864], [1280, 720], [1280, 768], [1280, 960], [1280, 1024], [1600, 1200],
].map(([width, height]) => ({ width, height }));

/** Écrans larges, qu'il faut un pilote plus récent pour proposer. */
const WIDE_MODES: ScreenSize[] = [[1440, 900], [1680, 1050], [1920, 1200]].map(([width, height]) => ({ width, height }));

/** Sans pilote graphique : le strict nécessaire. */
export const BASIC_MODES: ScreenSize[] = [{ width: 640, height: 480 }, { width: 800, height: 600 }];
export const SAFE_MODE: ScreenSize = BASIC_MODES[1];

const area = ({ width, height }: ScreenSize): number => width * height;
export const isSameSize = (a: ScreenSize | null, b: ScreenSize | null): boolean => a?.width === b?.width && a?.height === b?.height;

/** Les crans du curseur, de la plus petite résolution à la plus grande ; `null` est celle de la fenêtre du navigateur. */
export const screenModes = (native: ScreenSize, isWide = false): (ScreenSize | null)[] => {
  const others = [...MODES, ...(isWide ? WIDE_MODES : [])].filter((mode) => !isSameSize(mode, native)).sort((a, b) => area(a) - area(b));
  const index = others.findIndex((mode) => area(mode) > area(native));
  return index < 0 ? [...others, null] : [...others.slice(0, index), null, ...others.slice(index)];
};

/** Fréquences que l'écran affiche, puis celles que seule la carte sait produire. */
export const REFRESH_RATES = [60, 70, 72, 75] as const;
export const UNSUPPORTED_RATES = [85, 100, 120] as const;
export const isSupportedRate = (rate: number): boolean => (REFRESH_RATES as readonly number[]).includes(rate);
