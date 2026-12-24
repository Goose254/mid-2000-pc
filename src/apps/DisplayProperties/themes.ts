import { getBaseName, useFsStore } from '@/common/fs';
import { COLOR_SCHEMES, ColorScheme, DEFAULT_DISPLAY, DisplaySettings, withScheme } from '@/common/stores/displayStore';
import { isAccepted, styleAt } from '@/common/visualStyles/visualStyles';
import { SPECIAL_PATHS } from '@/apps/Explorer/locations';

export interface SavedTheme {
  path: string;
  name: string;
  settings: DisplaySettings;
}

export const LUNA_SCHEMES: ColorScheme[] = ['blue', 'olive', 'silver'];

const SECTION = '[MasterThemeSelector]';

/** Texte d'un fichier `.Theme`, au format INI de Windows. */
export const formatTheme = ({ wallpaper, position, color, scheme, styleFile }: DisplaySettings): string =>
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
    ...(styleFile ? [`Path=${styleFile}`] : []),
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
    scheme: oneOf(read('ColorStyle'), COLOR_SCHEMES, DEFAULT_DISPLAY.scheme),
    styleFile: read('Path') || null,
  };
};

/** Le style d'un thème a pu être supprimé, ou n'être pas signé : Luna le remplace. */
export const usableTheme = (settings: DisplaySettings): DisplaySettings => {
  const found = settings.styleFile ? styleAt(settings.styleFile) : null;
  const isKnown = found ? isAccepted(found) && found.style.schemes.some(({ id }) => id === settings.scheme) : !settings.styleFile && LUNA_SCHEMES.includes(settings.scheme);
  return isKnown ? settings : { ...settings, ...withScheme(settings, 'blue'), styleFile: null };
};

/** Thèmes enregistrés dans « Mes documents ». */
export const listThemes = (): SavedTheme[] => {
  const fs = useFsStore.getState();
  if (!fs.exists(SPECIAL_PATHS.myDocuments)) return [];
  return fs.readDir(SPECIAL_PATHS.myDocuments).flatMap(({ path, type }) => {
    if (type !== 'file' || !/\.theme$/i.test(path)) return [];
    const settings = parseTheme(fs.readFile(path));
    return settings ? [{ path, name: getBaseName(path).replace(/\.theme$/i, ''), settings: usableTheme(settings) }] : [];
  });
};

export const writeTheme = (path: string, settings: DisplaySettings): void =>
  useFsStore.getState().writeFile(path, formatTheme(settings));
