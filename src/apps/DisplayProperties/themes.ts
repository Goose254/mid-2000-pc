import { getBaseName, useFsStore } from '@/common/fs';
import { DEFAULT_DISPLAY, DisplaySettings } from '@/common/stores/displayStore';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';

export interface SavedTheme {
  path: string;
  name: string;
  settings: DisplaySettings;
}

const SECTION = '[MasterThemeSelector]';

/** Texte d'un fichier `.Theme`, au format INI de Windows. */
export const formatTheme = ({ wallpaper, position, color, scheme }: DisplaySettings): string =>
  [
    '; Copyright © Microsoft Corp. 1995-2001',
    '',
    '[Control Panel\\Colors]',
    `Background=${color}`,
    '',
    '[Control Panel\\Desktop]',
    `Wallpaper=${wallpaper ?? ''}`,
    `WallpaperStyle=${position}`,
    '',
    '[VisualStyles]',
    `ColorStyle=${scheme}`,
    '',
    SECTION,
    'MTSM=DABJDKT',
    '',
  ].join('\r\n');

/** Réglages lus dans un fichier `.Theme` ; `null` s'il n'en est pas un. */
export const parseTheme = (text: string): DisplaySettings | null => {
  if (!text.includes(SECTION)) return null;
  const read = (key: string) => new RegExp(`^${key}=(.*?)\\r?$`, 'm').exec(text)?.[1] ?? '';
  const oneOf = <T extends string>(value: string, allowed: readonly T[], fallback: T): T => allowed.find((item) => item === value) ?? fallback;
  const color = read('Background');
  return {
    ...DEFAULT_DISPLAY,
    wallpaper: read('Wallpaper') || null,
    position: oneOf(read('WallpaperStyle'), ['center', 'tile', 'stretch'], DEFAULT_DISPLAY.position),
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : DEFAULT_DISPLAY.color,
    scheme: oneOf(read('ColorStyle'), ['blue', 'olive', 'silver'], DEFAULT_DISPLAY.scheme),
  };
};

/** Thèmes enregistrés dans « Mes documents ». */
export const listThemes = (): SavedTheme[] => {
  const fs = useFsStore.getState();
  if (!fs.exists(SPECIAL_PATHS.myDocuments)) return [];
  return fs.readDir(SPECIAL_PATHS.myDocuments).flatMap(({ path, type }) => {
    if (type !== 'file' || !/\.theme$/i.test(path)) return [];
    const settings = parseTheme(fs.readFile(path));
    return settings ? [{ path, name: getBaseName(path).replace(/\.theme$/i, ''), settings }] : [];
  });
};

export const writeTheme = (path: string, settings: DisplaySettings): void =>
  useFsStore.getState().writeFile(path, formatTheme(settings));
