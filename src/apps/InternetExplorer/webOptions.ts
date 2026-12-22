import { createSettingsStore } from '@/common/stores/settingsStore';

export type Underline = 'always' | 'hover' | 'never';

/** Niveaux de sécurité de la zone Internet, du plus permissif au plus strict. */
export const SECURITY_LEVELS = ['low', 'medium', 'high'] as const;
/** Niveaux de confidentialité, idem. */
export const PRIVACY_LEVELS = ['acceptAll', 'medium', 'blockAll'] as const;

export interface WebOptions {
  underline: Underline;
  showsPictures: boolean;
  /** Au niveau « Haute », rien ne se télécharge. */
  security: number;
  privacy: number;
  blocksPopups: boolean;
}

export const DEFAULT_WEB_OPTIONS: WebOptions = { underline: 'always', showsPictures: true, security: 1, privacy: 1, blocksPopups: true };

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
