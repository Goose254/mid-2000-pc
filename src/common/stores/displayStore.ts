import { create } from 'zustand';
import { currentMachine } from '../network/machine';
import { readStored, writeStored } from '../utils/storage';
import { currentWallpaper } from '../wallpapers';

const STORAGE_KEY = 'mid-2000-pc-display-v1';

export type WallpaperPosition = 'center' | 'tile' | 'stretch';
export type ColorScheme = 'blue' | 'olive' | 'silver';
export type ScreensaverId = 'pipes' | 'stars' | 'curves' | 'marquee' | 'logo' | 'blank';

/** Icônes de Windows que « Éléments du Bureau » montre ou retire. */
export type OptionalDesktopIcon = 'my-documents' | 'my-computer' | 'network-places' | 'internet-explorer';

export interface DisplaySettings {
  /** Papier peint fourni (`bliss`...), chemin d'une image, ou `null`. */
  wallpaper: string | null;
  position: WallpaperPosition;
  /** Couleur du Bureau, visible sans papier peint ou autour de lui. */
  color: string;
  scheme: ColorScheme;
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
export const SCHEME_COLORS: Record<ColorScheme, string> = { blue: '#004e98', olive: '#8ba169', silver: '#585768' };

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
  screensaver: 'logo',
  screensaverDelay: 10,
  lockOnResume: false,
  marqueeText: 'Windows XP',
  desktopIcons: ['my-documents', 'my-computer'],
};

/** SALON n'a pas le même fond : on sait tout de suite devant quel écran on est. */
export const defaultDisplay = (): DisplaySettings =>
  currentMachine() === 'salon' ? { ...DEFAULT_DISPLAY, wallpaper: 'autumn', color: SCHEME_COLORS.olive, scheme: 'olive' } : DEFAULT_DISPLAY;

interface DisplayState {
  settings: DisplaySettings;
  change: (changes: Partial<DisplaySettings>) => void;
}

const readSettings = (): DisplaySettings => {
  const settings = { ...defaultDisplay(), ...(readStored(STORAGE_KEY) as Partial<DisplaySettings> | null) };
  return { ...settings, wallpaper: currentWallpaper(settings.wallpaper) };
};

/** Réglages de « Propriétés de Affichage », conservés d'une visite à l'autre. */
export const useDisplayStore = create<DisplayState>((set, get) => ({
  settings: readSettings(),
  change: (changes) => {
    const settings = { ...get().settings, ...changes };
    writeStored(STORAGE_KEY, settings);
    set({ settings });
  },
}));
