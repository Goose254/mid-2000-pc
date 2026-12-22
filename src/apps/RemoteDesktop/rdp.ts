/** Fichiers .rdp : une ligne par réglage, `nom:type:valeur`. */

export const SPEEDS = ['modem28', 'modem56', 'broadband', 'lan', 'custom'] as const;
export type Speed = (typeof SPEEDS)[number];
export const EFFECTS = ['wallpaper', 'dragContents', 'animations', 'themes', 'bitmapCache'] as const;
export type Effect = (typeof EFFECTS)[number];

export interface RdpSettings {
  address: string;
  username: string;
  domain: string;
  savesPassword: boolean;
  /** `null` : plein écran. */
  size: { width: number; height: number } | null;
  colors: 8 | 15 | 16 | 24;
  hasBar: boolean;
  /** 0 : ici, 1 : sur l'ordinateur distant, 2 : ne pas jouer. */
  sound: 0 | 1 | 2;
  /** 0 : ici, 1 : sur l'ordinateur distant, 2 : en plein écran seulement. */
  keyboard: 0 | 1 | 2;
  drives: boolean;
  printers: boolean;
  ports: boolean;
  smartCards: boolean;
  startsProgram: boolean;
  program: string;
  programFolder: string;
  effects: Effect[];
}

export const DEFAULT_RDP: RdpSettings = {
  address: '',
  username: '',
  domain: '',
  savesPassword: false,
  size: null,
  colors: 16,
  hasBar: true,
  sound: 0,
  keyboard: 2,
  drives: false,
  printers: true,
  ports: false,
  smartCards: true,
  startsProgram: false,
  program: '',
  programFolder: '',
  effects: ['themes', 'bitmapCache'],
};

/** Ce que chaque vitesse de connexion permet. */
const SPEED_EFFECTS: Record<Exclude<Speed, 'custom'>, readonly Effect[]> = {
  modem28: ['bitmapCache'],
  modem56: ['themes', 'bitmapCache'],
  broadband: ['dragContents', 'animations', 'themes', 'bitmapCache'],
  lan: EFFECTS,
};

export const effectsOf = (speed: Speed): Effect[] => (speed === 'custom' ? [] : [...SPEED_EFFECTS[speed]]);

/** Vitesse dont les réglages sont exactement ceux-là, sinon « Personnalisé ». */
export const speedOf = (effects: readonly Effect[]): Speed =>
  SPEEDS.find((speed) => speed !== 'custom' && SPEED_EFFECTS[speed].length === effects.length && effects.every((effect) => SPEED_EFFECTS[speed].includes(effect))) ??
  'custom';

const flag = (value: boolean): string => `i:${value ? 1 : 0}`;

/** Contenu du fichier. Le mot de passe n'y est jamais écrit. */
export const formatRdp = (settings: RdpSettings): string => {
  const has = (effect: Effect) => settings.effects.includes(effect);
  const lines: [string, string][] = [
    ['screen mode id', `i:${settings.size ? 1 : 2}`],
    ...(settings.size ? ([['desktopwidth', `i:${settings.size.width}`], ['desktopheight', `i:${settings.size.height}`]] as [string, string][]) : []),
    ['session bpp', `i:${settings.colors}`],
    ['full address', `s:${settings.address}`],
    ['keyboardhook', `i:${settings.keyboard}`],
    ['audiomode', `i:${settings.sound}`],
    ['redirectdrives', flag(settings.drives)],
    ['redirectprinters', flag(settings.printers)],
    ['redirectcomports', flag(settings.ports)],
    ['redirectsmartcards', flag(settings.smartCards)],
    ['displayconnectionbar', flag(settings.hasBar)],
    ['username', `s:${settings.username}`],
    ['domain', `s:${settings.domain}`],
    ['alternate shell', `s:${settings.startsProgram ? settings.program : ''}`],
    ['shell working directory', `s:${settings.startsProgram ? settings.programFolder : ''}`],
    ['disable wallpaper', flag(!has('wallpaper'))],
    ['disable full window drag', flag(!has('dragContents'))],
    ['disable menu anims', flag(!has('animations'))],
    ['disable themes', flag(!has('themes'))],
    ['bitmapcachepersistenable', flag(has('bitmapCache'))],
  ];
  return lines.map(([name, value]) => `${name}:${value}`).join('\r\n') + '\r\n';
};

/** Relit un fichier ; ce qui manque ou n'a pas de sens garde sa valeur par défaut. `null` si ce n'en est pas un. */
export const parseRdp = (text: string): RdpSettings | null => {
  const values = new Map<string, string>();
  for (const line of text.replace(/^\ufeff/, '').split(/\r?\n/)) {
    const [, name, value] = /^([^:]+):[isb]:(.*)$/i.exec(line.trim()) ?? [];
    if (name) values.set(name.toLowerCase(), value);
  }
  if (values.size === 0) return null;

  const read = (name: string, fallback: string) => values.get(name) ?? fallback;
  const number = (name: string): number => Number.parseInt(read(name, ''), 10);
  const isOn = (name: string, fallback: boolean) => (values.has(name) ? number(name) === 1 : fallback);
  const oneOf = <T extends number>(name: string, allowed: readonly T[], fallback: T): T => allowed.find((value) => value === number(name)) ?? fallback;
  const [width, height] = [number('desktopwidth'), number('desktopheight')];
  const isWindow = number('screen mode id') === 1 && width >= 200 && height >= 200;
  const program = read('alternate shell', '');
  const isShown: Record<Effect, boolean> = {
    wallpaper: !isOn('disable wallpaper', true),
    dragContents: !isOn('disable full window drag', true),
    animations: !isOn('disable menu anims', true),
    themes: !isOn('disable themes', false),
    bitmapCache: isOn('bitmapcachepersistenable', true),
  };
  return {
    address: read('full address', ''),
    username: read('username', ''),
    domain: read('domain', ''),
    savesPassword: false,
    size: isWindow ? { width, height } : null,
    colors: oneOf('session bpp', [8, 15, 16, 24], DEFAULT_RDP.colors),
    hasBar: isOn('displayconnectionbar', true),
    sound: oneOf('audiomode', [0, 1, 2], DEFAULT_RDP.sound),
    keyboard: oneOf('keyboardhook', [0, 1, 2], DEFAULT_RDP.keyboard),
    drives: isOn('redirectdrives', false),
    printers: isOn('redirectprinters', true),
    ports: isOn('redirectcomports', false),
    smartCards: isOn('redirectsmartcards', true),
    startsProgram: program !== '',
    program,
    programFolder: read('shell working directory', ''),
    effects: EFFECTS.filter((effect) => isShown[effect]),
  };
};

/** Tailles proposées par le curseur : celles qui tiennent à l'écran, puis le plein écran (`null`). */
export const desktopSizes = (screen: { width: number; height: number }): RdpSettings['size'][] => [
  ...[
    { width: 640, height: 480 },
    { width: 800, height: 600 },
    { width: 1024, height: 768 },
    { width: 1280, height: 1024 },
    { width: 1600, height: 1200 },
  ].filter(({ width, height }) => width < screen.width && height < screen.height),
  null,
];
