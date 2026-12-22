import { create } from 'zustand';
import { readStored, writeStored } from '../utils/storage';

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

export const DEFAULT_DISPLAY: DisplaySettings = {
  wallpaper: 'bliss',
  position: 'stretch',
  color: '#004e98',
  scheme: 'blue',
  screensaver: 'logo',
  screensaverDelay: 10,
  lockOnResume: false,
  marqueeText: 'Windows XP',
  desktopIcons: ['my-documents', 'my-computer'],
};

interface DisplayState {
  settings: DisplaySettings;
  change: (changes: Partial<DisplaySettings>) => void;
}

/** Réglages de « Propriétés de Affichage », conservés d'une visite à l'autre. */
export const useDisplayStore = create<DisplayState>((set, get) => ({
  settings: { ...DEFAULT_DISPLAY, ...(readStored(STORAGE_KEY) as Partial<DisplaySettings> | null) },
  change: (changes) => {
    const settings = { ...get().settings, ...changes };
    writeStored(STORAGE_KEY, settings);
    set({ settings });
  },
}));
