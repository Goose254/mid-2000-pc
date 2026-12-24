import { create } from 'zustand';
import { currentMachine } from '../network/machine';
import { readStored, writeStored } from '../utils/storage';
import { currentWallpaper } from '../wallpapers';

const STORAGE_KEY = 'mid-2000-pc-display-v1';

export type WallpaperPosition = 'center' | 'tile' | 'stretch';
/** Modèles de couleurs : les trois de Luna, puis ceux des autres styles visuels (`common/visualStyles`). */
export const COLOR_SCHEMES = ['blue', 'olive', 'silver', 'royale', 'noir', 'zune', 'embedded', 'inspirat-aqua', 'inspirat-graphite', 'inspirat-typha'] as const;
export type ColorScheme = (typeof COLOR_SCHEMES)[number];
/** Ceux de Windows, et celui que pose un programme d'Essayez-Moi. */
export type ScreensaverId = 'pipes' | 'stars' | 'curves' | 'marquee' | 'logo' | 'blank' | 'aquarium';

/** Icônes de Windows que « Éléments du Bureau » montre ou retire. */
export type OptionalDesktopIcon = 'my-documents' | 'my-computer' | 'network-places' | 'internet-explorer';

export interface DisplaySettings {
  /** Papier peint fourni (`bliss`...), chemin d'une image, ou `null`. */
  wallpaper: string | null;
  position: WallpaperPosition;
  /** Couleur du Bureau, visible sans papier peint ou autour de lui. */
  color: string;
  scheme: ColorScheme;
  /** Fichier `.msstyles` d'où vient le modèle, ou `null` pour Luna. */
  styleFile: string | null;
  screensaver: ScreensaverId | null;
  /** Attente avant l'écran de veille, en minutes. */
  screensaverDelay: number;
  /** « À la reprise, afficher l'écran d'accueil ». */
  lockOnResume: boolean;
  /** Texte de l'écran de veille « Texte défilant ». */
  marqueeText: string;
  desktopIcons: OptionalDesktopIcon[];
}

/** Couleur du Bureau que chaque modèle de couleurs apporte avec lui. */
export const SCHEME_COLORS: Record<ColorScheme, string> = {
  blue: '#004e98',
  olive: '#8ba169',
  silver: '#585768',
  royale: '#000040',
  noir: '#101a26',
  zune: '#1a1a1a',
  embedded: '#000040',
  'inspirat-aqua': '#267edd',
  'inspirat-graphite': '#424351',
  'inspirat-typha': '#9bb54f',
};

/** Changer de modèle change aussi la couleur du Bureau, sauf si elle a été choisie. */
export const withScheme = ({ scheme, color }: Pick<DisplaySettings, 'scheme' | 'color'>, next: ColorScheme): Pick<DisplaySettings, 'scheme' | 'color'> => ({
  scheme: next,
  color: color === SCHEME_COLORS[scheme] ? SCHEME_COLORS[next] : color,
});

export const DEFAULT_DISPLAY: DisplaySettings = {
  wallpaper: 'bliss',
  position: 'stretch',
  color: SCHEME_COLORS.blue,
  scheme: 'blue',
  styleFile: null,
  screensaver: 'logo',
  screensaverDelay: 10,
  lockOnResume: false,
  marqueeText: 'Windows XP',
  desktopIcons: ['my-documents', 'my-computer'],
};

/** SALON n'a pas le même fond : on sait tout de suite devant quel écran on est. */
export const defaultDisplay = (): DisplaySettings =>
  currentMachine() === 'salon' ? { ...DEFAULT_DISPLAY, wallpaper: 'autumn', color: SCHEME_COLORS.olive, scheme: 'olive' } : DEFAULT_DISPLAY;

/** Papier peint d'un bureau. */
export type Backdrop = Pick<DisplaySettings, 'wallpaper' | 'position'>;

interface DisplayState {
  settings: DisplaySettings;
  /** Papier peint du premier bureau, mis de côté tant qu'on en regarde un autre (Cube) : lui seul est enregistré. */
  aside: Backdrop | null;
  change: (changes: Partial<DisplaySettings>) => void;
}

const readSettings = (): DisplaySettings => {
  const settings = { ...defaultDisplay(), ...(readStored(STORAGE_KEY) as Partial<DisplaySettings> | null) };
  return { ...settings, wallpaper: currentWallpaper(settings.wallpaper) };
};

/** Réglages de « Propriétés de Affichage », conservés d'une visite à l'autre. */
export const useDisplayStore = create<DisplayState>((set, get) => ({
  settings: readSettings(),
  aside: null,
  change: (changes) => {
    const settings = { ...get().settings, ...changes };
    writeStored(STORAGE_KEY, { ...settings, ...get().aside });
    set({ settings });
  },
}));
