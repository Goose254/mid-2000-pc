import { readStored, writeStored } from '../utils/storage';
import { EnumField, SUBMENUS } from './menus';

const STORAGE_KEY = 'mid-2000-pc-cmos-v1';

/** Choix de l'utilisateur, par champ : index parmi ses options. */
export type CmosValues = Record<string, number>;

/** Mémoire CMOS : les réglages du Setup et ses mots de passe (vide = aucun). */
export interface Cmos {
  values: CmosValues;
  supervisorPassword: string;
  userPassword: string;
}

/** Clé de mémorisation d'une valeur. */
export const valueKey = (submenuId: string, fieldId: string): string => `${submenuId}::${fieldId}`;

const forEachEnum = (visit: (key: string, field: EnumField, submenuId: string) => void): void =>
  SUBMENUS.forEach((submenu) =>
    submenu.fields.forEach((field) => {
      if (field.kind === 'enum') visit(valueKey(submenu.id, field.id), field, submenu.id);
    })
  );

/** Valeurs d'usine : « Optimized » ou « Fail-Safe ». */
export const defaultValues = (which: 'opt' | 'fail'): CmosValues => {
  const values: CmosValues = {};
  forEachEnum((key, field) => {
    values[key] = field[which];
  });
  return values;
};

/**
 * Remplace des valeurs par celles de `source` : celles d'une page, ou toutes
 * sauf « Standard CMOS Features » depuis le menu principal.
 */
export const replaceValues = (values: CmosValues, source: CmosValues, submenuId: string | null): CmosValues => {
  const next = { ...values };
  forEachEnum((key, _field, id) => {
    if (submenuId === null ? id !== 'standard' : id === submenuId) next[key] = source[key];
  });
  return next;
};

/** Contenu de la mémoire, réparé : une valeur absente ou impossible reprend celle d'usine. */
export const parseCmos = (stored: unknown): Cmos => {
  const source = (typeof stored === 'object' && stored !== null ? stored : {}) as Partial<Record<keyof Cmos, unknown>>;
  const saved = (typeof source.values === 'object' && source.values !== null ? source.values : {}) as Record<string, unknown>;
  const values = defaultValues('opt');
  forEachEnum((key, field) => {
    const value = saved[key];
    if (typeof value === 'number' && field.options[value] !== undefined) values[key] = value;
  });
  const password = (value: unknown) => (typeof value === 'string' ? value : '');
  return {
    values,
    supervisorPassword: password(source.supervisorPassword),
    userPassword: password(source.userPassword),
  };
};

export const loadCmos = (): Cmos => parseCmos(readStored(STORAGE_KEY));

export const saveCmos = (cmos: Cmos): void => writeStored(STORAGE_KEY, cmos);

/** Le cavalier CLRTC : tout revient aux réglages d'usine. */
export const clearCmos = (): Cmos => {
  const cmos = parseCmos(null);
  saveCmos(cmos);
  return cmos;
};

/** Option choisie pour un champ, en toutes lettres. */
export const cmosOption = (cmos: Cmos, submenuId: string, fieldId: string): string => {
  const field = SUBMENUS.find((submenu) => submenu.id === submenuId)?.fields.find(({ id }) => id === fieldId);
  return field?.kind === 'enum' ? field.options[cmos.values[valueKey(submenuId, fieldId)] ?? field.opt] : '';
};

/** Un mot de passe est-il demandé, et quand ? */
export const passwordRequired = (cmos: Cmos, entersSetup: boolean): boolean =>
  (cmos.supervisorPassword !== '' || cmos.userPassword !== '') &&
  (entersSetup || cmosOption(cmos, 'advbios', 'security') === 'System');

export const isPasswordValid = (cmos: Cmos, password: string): boolean =>
  password !== '' && [cmos.supervisorPassword, cmos.userPassword].includes(password);

/** Périphériques de ce PC sur lesquels il sait démarrer. */
export const BOOT_DEVICES = ['Floppy', 'HDD-0', 'CD-ROM'] as const;
export type BootDevice = (typeof BOOT_DEVICES)[number];

const isBootDevice = (name: string): name is BootDevice => (BOOT_DEVICES as readonly string[]).includes(name);

/** Ordre d'amorçage : les trois choix du Setup, puis les autres si « Boot Other Device » le permet. */
export const bootOrder = (cmos: Cmos): BootDevice[] => {
  const chosen = ['boot1', 'boot2', 'boot3'].map((field) => cmosOption(cmos, 'advbios', field)).filter(isBootDevice);
  const others = cmosOption(cmos, 'advbios', 'bootother') === 'Enabled' ? BOOT_DEVICES : [];
  return [...new Set([...chosen, ...others])];
};
