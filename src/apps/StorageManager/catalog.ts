/** Ce que le site écrit dans le `localStorage`, clé par clé. */

export const GROUPS = ['windows', 'programs', 'internet', 'games', 'restore', 'machine', 'link', 'other'] as const;
export type Group = (typeof GROUPS)[number];

/** Ce que l'on perd en supprimant l'élément ; chacun a sa phrase dans les catalogues de textes. */
export type Effect =
  | 'settings' | 'history' | 'scores' | 'game' | 'users' | 'administrator' | 'mail' | 'contacts' | 'web' | 'installed' | 'components' | 'tasks' | 'registry'
  | 'devices' | 'events' | 'clipbook' | 'marker' | 'restore' | 'point' | 'cmos' | 'clock' | 'disk' | 'content' | 'link' | 'language' | 'licences' | 'tried' | 'josette' | 'kevin' | 'kevinSite' | 'unknown';

/** `text` n'est pas du JSON : la valeur est lue telle quelle. */
export type Shape = 'object' | 'array' | 'number' | 'string' | 'boolean' | 'text' | 'any';

export interface Entry {
  /** Clé du nom compréhensible (`item.…`). */
  label: string;
  group: Group;
  effect: Effect;
  shape: Shape;
  /** Champ dont on compte les éléments ; sinon, ceux de la valeur elle-même. */
  counts?: string;
  /** État passager, recréé sans cesse : il ne s'exporte pas. */
  isTransient?: boolean;
}

export const hasOwn = (value: object, key: string): boolean => Object.prototype.hasOwnProperty.call(value, key);

const PREFIX = 'mid-2000-pc-';
/** Langue du site, commune à tous les ordinateurs : seule clé qui n'est à aucun d'eux. */
export const LANGUAGE_KEY = 'i18nextLng';
export const RESTORE_INDEX = `${PREFIX}restore-v1`;

type Rest = Partial<Omit<Entry, 'label' | 'group'>>;

const entry = (label: string, group: Group, rest: Rest = {}): Entry => ({ label, group, effect: 'settings', shape: 'object', ...rest });

/** Réglages au nom habituel : `mid-2000-pc-…-v1`. */
const usual = (group: Group, names: Record<string, Rest>): Record<string, Entry> =>
  Object.fromEntries(Object.entries(names).map(([name, rest]) => [`${PREFIX}${name}-v1`, entry(name, group, rest)]));

export const CATALOG: Record<string, Entry> = {
  ...usual('windows', {
    display: {}, effects: {}, screen: {}, 'custom-colors': { counts: 'colors' }, taskbar: {}, 'start-menu': {}, desktop: {}, 'folder-options': {}, 'recycle-bin': {},
    sound: {}, input: {}, power: {}, 'time-zone': {}, 'time-server': {}, location: {}, speech: {}, computer: {}, system: {}, remote: {},
    network: {}, 'network-drives': { counts: 'drives' }, security: {}, services: { counts: 'states' }, startup: { counts: 'disabled' },
    printers: { counts: 'printers' }, page: {}, search: {}, hardware: {}, autoplay: {}, recording: {}, cleanup: {}, defrag: {},
    devices: { effect: 'devices' }, ports: {}, 'disk-policies': {},
    users: { effect: 'users', counts: 'users' },
    administrator: { effect: 'administrator', shape: 'string' },
    programs: { effect: 'installed', counts: 'programs' },
    components: { effect: 'components', shape: 'array' },
    updates: { counts: 'installed', effect: 'history' },
    registry: { effect: 'registry', counts: 'values' },
    tasks: { effect: 'tasks', counts: 'tasks' },
    'task-check': { effect: 'marker', shape: 'number' },
    events: { effect: 'events', counts: 'events' },
    recent: { effect: 'history', shape: 'array' },
    'recent-files': { effect: 'history' },
    'run-history': { effect: 'history', shape: 'array' },
    'program-use': { effect: 'history', counts: 'launches' },
    tour: { effect: 'marker', shape: 'boolean' },
    oobe: { effect: 'marker', shape: 'number', isTransient: true },
  }),
  'desktop-icon-positions-v1': entry('desktop-icon-positions', 'windows'),
  ...usual('programs', {
    calculator: {}, notepad: {}, wordpad: {}, osk: {}, magnifier: {}, dxdiag: {}, 'media-player': {}, taskmgr: {}, mixer: {}, 'remote-desktop': {}, dialer: {},
    help: { counts: 'favorites' },
    clipbook: { effect: 'clipbook', counts: 'pages' },
    licences: { effect: 'licences', counts: 'owned' },
    shareware: {},
    tried: { effect: 'tried', counts: 'tried' },
    josette: { effect: 'josette', counts: 'letters' },
    kevin: { effect: 'kevin', counts: 'letters' },
    'kevin-site': { effect: 'kevinSite', shape: 'string' },
    'kevin-countdown': { effect: 'marker', shape: 'number' },
  }),
  ...usual('internet', {
    browser: { effect: 'web', counts: 'visits' }, web: { effect: 'web', counts: 'visits' }, 'web-options': {},
    mail: { effect: 'mail', counts: 'messages' }, contacts: { effect: 'contacts', counts: 'contacts' }, messenger: {}, winchat: {},
  }),
  ...usual('games', {
    solitaire: {}, hearts: {}, 'zone-spades': {}, 'zone-backgammon': {},
    'heavy-weather': { effect: 'scores' }, 'home-page': { effect: 'game' },
    freecell: { effect: 'scores' }, 'freecell-options': {},
    spider: { shape: 'number' }, 'spider-options': {}, 'spider-records': { effect: 'scores' }, 'spider-saved': { effect: 'game' },
  }),
  'minesweeper-options-v1': entry('minesweeper-options', 'games'),
  'minesweeper-best-times-v1': entry('minesweeper-best-times', 'games', { effect: 'scores' }),
  [RESTORE_INDEX]: entry('restore', 'restore', { effect: 'restore', counts: 'points' }),
  ...usual('machine', {
    cmos: { effect: 'cmos' },
    'machine-noise': {},
    'clock-offset': { effect: 'clock', shape: 'number' },
    // Le disque des premières versions, ou d'un navigateur sans IndexedDB.
    fs: { effect: 'disk' },
  }),
  ...Object.fromEntries(
    ['power', 'remote', 'session', 'shutdown'].map((name) => [`pc-link-${name}`, entry(`link-${name}`, 'link', { effect: 'link', isTransient: true })])
  ),
};

const LANGUAGE = entry('language', 'windows', { effect: 'language', shape: 'text' });
const MESSAGE = entry('link-message', 'link', { effect: 'link', isTransient: true });
const POINT = entry('restore-point', 'restore', { effect: 'point' });
/** Clé du simulateur que ce catalogue ne connaît pas : une ancienne version, ou une plus récente. */
const UNKNOWN = entry('unknown', 'other', { effect: 'unknown', shape: 'any' });

const POINT_KEY = /^mid-2000-pc-restore-point-(\d+)$/;

/** Numéro d'un point de restauration, d'après sa clé. */
export const pointIdOf = (key: string): number | null => {
  const match = POINT_KEY.exec(key);
  return match && Number(match[1]);
};

/** Fiche d'une clé, sans le préfixe de SALON ; `null` si elle n'est pas au simulateur. */
export const describeKey = (key: string): Entry | null => {
  if (key === LANGUAGE_KEY) return LANGUAGE;
  if (hasOwn(CATALOG, key)) return CATALOG[key];
  if (key.startsWith('pc-link-message-')) return MESSAGE;
  if (POINT_KEY.test(key)) return POINT;
  return key.startsWith(PREFIX) ? UNKNOWN : null;
};

const shapeOf = (value: unknown): Shape | 'null' =>
  value === null ? 'null' : Array.isArray(value) ? 'array' : (typeof value as Shape);

/** Cette valeur est-elle de celles que le site range sous cette clé ? */
export const hasShape = ({ shape }: Entry, raw: string): boolean => {
  if (shape === 'text') return /^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(raw);
  try {
    const found = shapeOf(JSON.parse(raw));
    return shape === 'any' || found === shape;
  } catch {
    return false;
  }
};

const sizeOf = (value: unknown): number | null => {
  if (Array.isArray(value)) return value.length;
  return typeof value === 'object' && value !== null ? Object.keys(value).length : null;
};

/** Nombre d'entrées d'une valeur ; 1 pour une valeur simple. */
export const countEntries = ({ counts }: Pick<Entry, 'counts'>, raw: string): number => {
  try {
    const value: unknown = JSON.parse(raw);
    const counted = counts === undefined ? null : sizeOf((value as Record<string, unknown> | null)?.[counts]);
    return counted ?? sizeOf(value) ?? 1;
  } catch {
    return 1;
  }
};
