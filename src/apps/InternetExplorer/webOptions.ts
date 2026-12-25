import { createSettingsStore } from '@/common/stores/settingsStore';

export type Underline = 'always' | 'hover' | 'never';

/** Niveaux de sécurité de la zone Internet, du plus permissif au plus strict. */
export const SECURITY_LEVELS = ['low', 'medium', 'high'] as const;
/** Niveaux de confidentialité, idem. */
export const PRIVACY_LEVELS = ['acceptAll', 'medium', 'blockAll'] as const;

/** Niveaux du bloqueur de fenêtres intempestives, du plus strict au plus permissif. */
export const POPUP_LEVELS = ['high', 'medium', 'low'] as const;

export interface WebOptions {
  underline: Underline;
  showsPictures: boolean;
  /** Au niveau « Haute », rien ne se télécharge. */
  security: number;
  privacy: number;
  blocksPopups: boolean;
  popupLevel: (typeof POPUP_LEVELS)[number];
  /** Sites dont les fenêtres intempestives sont toujours les bienvenues. */
  popupSites: string[];
  playsPopupSound: boolean;
  showsPopupBar: boolean;
  /** « Avez-vous remarqué la barre d'informations ? » a eu sa réponse. */
  knowsPopupBar: boolean;
  /** Les vraies adresses peuvent partir chez archive.org, qui en garde des copies d'époque. */
  usesArchive: boolean;
}

export const DEFAULT_WEB_OPTIONS: WebOptions = {
  underline: 'always', showsPictures: true, security: 1, privacy: 1,
  blocksPopups: true, popupLevel: 'medium', popupSites: [], playsPopupSound: true, showsPopupBar: true, knowsPopupBar: false, usesArchive: false,
};

export const useWebOptions = createSettingsStore<WebOptions>('mid-2000-pc-web-options-v1', DEFAULT_WEB_OPTIONS);

/** Ce que les options changent à l'apparence des pages. */
export const optionsStyle = ({ underline, showsPictures }: WebOptions): string =>
  [
    underline !== 'always' && 'a { text-decoration: none !important; }',
    underline === 'hover' && 'a:hover { text-decoration: underline !important; }',
    !showsPictures && 'img, svg { visibility: hidden; }',
  ]
    .filter(Boolean)
    .join('\n');
