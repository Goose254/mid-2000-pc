/**
 * Registre. Les réglages de la simulation y sont vivants : les lire ou les
 * modifier ici revient à passer par leur panneau. Le reste est décoratif, et
 * les clés que crée l'utilisateur sont conservées à part.
 */
import { HOME_URL } from '@/apps/InternetExplorer/address';
import { useWebStore } from '@/apps/InternetExplorer/webStore';
import { useSoundStore } from '@/common/sound/soundStore';
import { useComputerStore } from '@/common/stores/computerStore';
import { useDisplayStore } from '@/common/stores/displayStore';
import { useFolderOptionsStore } from '@/common/stores/folderOptionsStore';
import { useInputStore } from '@/common/stores/inputStore';
import { useNetworkStore } from '@/common/stores/networkStore';
import { usePowerStore } from '@/common/stores/powerStore';
import { useSecurityStore } from '@/common/stores/securityStore';
import { createSettingsStore } from '@/common/stores/settingsStore';
import { useTaskbarSettingsStore } from '@/common/stores/taskbarSettingsStore';
import { useUsersStore } from '@/common/stores/usersStore';

export type ValueType = 'REG_SZ' | 'REG_DWORD';

export interface RegistryValue {
  /** Chemin de la clé, depuis la ruche. */
  path: string;
  /** Vide pour la valeur « (par défaut) ». */
  name: string;
  type: ValueType;
  data: string | number;
}

interface LiveValue extends Omit<RegistryValue, 'data'> {
  read: () => string | number;
  /** Refuse (`false`) une donnée hors limites. */
  write: (data: string | number) => boolean | void;
}

export const HIVES = ['HKEY_CLASSES_ROOT', 'HKEY_CURRENT_USER', 'HKEY_LOCAL_MACHINE', 'HKEY_USERS', 'HKEY_CURRENT_CONFIG'];

const HKCU = 'HKEY_CURRENT_USER';
const HKLM = 'HKEY_LOCAL_MACHINE';
const EXPLORER = `${HKCU}\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced`;
const FIREWALL = `${HKLM}\\SYSTEM\\CurrentControlSet\\Services\\SharedAccess\\Parameters\\FirewallPolicy\\StandardProfile`;
const NT = `${HKLM}\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion`;

const text = (path: string, name: string, read: () => string, write: (data: string) => boolean | void): LiveValue => ({
  path,
  name,
  type: 'REG_SZ',
  read,
  write: (data) => write(String(data)),
});

/** Nombre borné, écrit en texte comme dans le Panneau de configuration de Windows. */
const number = (path: string, name: string, [min, max]: [number, number], read: () => number, write: (data: number) => void): LiveValue =>
  text(path, name, () => String(read()), (data) => {
    const value = Number(data);
    if (!Number.isInteger(value) || value < min || value > max) return false;
    write(value);
  });

const flag = (path: string, name: string, read: () => boolean, write: (isOn: boolean) => void): LiveValue => ({
  path,
  name,
  type: 'REG_DWORD',
  read: () => Number(read()),
  write: (data) => write(Number(data) !== 0),
});

const input = () => useInputStore.getState();
const folders = () => useFolderOptionsStore.getState();
const taskbar = () => useTaskbarSettingsStore.getState();
const display = () => useDisplayStore.getState();

const LIVE: LiveValue[] = [
  number(`${HKCU}\\Control Panel\\Mouse`, 'DoubleClickSpeed', [200, 900], () => input().settings.doubleClickMs, (doubleClickMs) => input().change({ doubleClickMs })),
  number(`${HKCU}\\Control Panel\\Mouse`, 'MouseTrails', [0, 12], () => input().settings.pointerTrails, (pointerTrails) => input().change({ pointerTrails })),
  number(`${HKCU}\\Control Panel\\Desktop`, 'WheelScrollLines', [1, 20], () => input().settings.wheelLines, (wheelLines) => input().change({ wheelLines })),
  number(`${HKCU}\\Control Panel\\Desktop`, 'ScreenSaveTimeOut', [1, 999], () => display().settings.screensaverDelay, (screensaverDelay) => display().change({ screensaverDelay })),
  text(`${HKCU}\\Control Panel\\Desktop`, 'Wallpaper', () => display().settings.wallpaper ?? '', (wallpaper) => display().change({ wallpaper: wallpaper || null })),
  text(`${HKCU}\\Control Panel\\Colors`, 'Background', () => display().settings.color, (color) => {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return false;
    display().change({ color });
  }),
  flag(`${HKCU}\\Control Panel\\Accessibility\\HighContrast`, 'On', () => input().settings.highContrast, (highContrast) => input().change({ highContrast })),
  flag(`${HKCU}\\Control Panel\\Accessibility\\StickyKeys`, 'On', () => input().settings.stickyKeys, (stickyKeys) => input().change({ stickyKeys })),
  flag(`${HKCU}\\Control Panel\\Sound`, 'Beep', () => !useSoundStore.getState().settings.isMuted, (isOn) => useSoundStore.getState().change({ isMuted: !isOn })),
  text(`${HKCU}\\Software\\Microsoft\\Internet Explorer\\Main`, 'Start Page', () => useWebStore.getState().homePage, (page) => useWebStore.getState().setHomePage(page || HOME_URL)),
  flag(EXPLORER, 'Hidden', () => folders().options.showHidden, (showHidden) => folders().setOptions({ ...folders().options, showHidden })),
  flag(EXPLORER, 'HideFileExt', () => folders().options.hideExtensions, (hideExtensions) => folders().setOptions({ ...folders().options, hideExtensions })),
  flag(EXPLORER, 'WebView', () => folders().options.commonTasks, (commonTasks) => folders().setOptions({ ...folders().options, commonTasks })),
  flag(EXPLORER, 'TaskbarGlomming', () => taskbar().settings.groupSimilar, (groupSimilar) => taskbar().change({ groupSimilar })),
  flag(EXPLORER, 'TaskbarSizeMove', () => !taskbar().settings.locked, (isOn) => taskbar().change({ locked: !isOn })),
  text(`${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\ComputerName\\ComputerName`, 'ComputerName', () => useComputerStore.getState().name, (name) => {
    if (!/^[A-Z0-9-]{1,15}$/.test(name)) return false;
    const { description, change } = useComputerStore.getState();
    change({ name, description });
  }),
  flag(`${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Power`, 'HibernateEnabled', () => usePowerStore.getState().settings.hibernation, (hibernation) => usePowerStore.getState().change({ hibernation })),
  flag(`${HKLM}\\SYSTEM\\CurrentControlSet\\Control\\Network\\Connection`, 'ShowIcon', () => useNetworkStore.getState().settings.showTrayIcon, (showTrayIcon) => useNetworkStore.getState().change({ showTrayIcon })),
  flag(FIREWALL, 'EnableFirewall', () => useSecurityStore.getState().settings.isFirewallOn, (isFirewallOn) => useSecurityStore.getState().change({ isFirewallOn })),
  flag(FIREWALL, 'DoNotAllowExceptions', () => useSecurityStore.getState().settings.blocksAll, (blocksAll) => useSecurityStore.getState().change({ blocksAll })),
];

const FIXED: RegistryValue[] = [
  ...Object.entries({ '.bmp': 'Paint.Picture', '.doc': 'Wordpad.Document.1', '.mp3': 'mp3file', '.rtf': 'rtffile', '.txt': 'txtfile', '.wav': 'soundrec' }).map(
    ([extension, data]): RegistryValue => ({ path: `HKEY_CLASSES_ROOT\\${extension}`, name: '', type: 'REG_SZ', data })
  ),
  { path: NT, name: 'ProductName', type: 'REG_SZ', data: 'Microsoft Windows XP' },
  { path: NT, name: 'CurrentVersion', type: 'REG_SZ', data: '5.1' },
  { path: NT, name: 'CurrentBuildNumber', type: 'REG_SZ', data: '2600' },
  { path: NT, name: 'CSDVersion', type: 'REG_SZ', data: 'Service Pack 3' },
  { path: NT, name: 'ProductId', type: 'REG_SZ', data: '55274-640-1011873-23081' },
  { path: NT, name: 'PathName', type: 'REG_SZ', data: 'C:\\WINDOWS' },
  { path: `${NT}\\Winlogon`, name: 'Shell', type: 'REG_SZ', data: 'Explorer.exe' },
  { path: `${NT}\\Winlogon`, name: 'Userinit', type: 'REG_SZ', data: 'C:\\WINDOWS\\system32\\userinit.exe,' },
  { path: `${HKLM}\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run`, name: 'ctfmon.exe', type: 'REG_SZ', data: 'C:\\WINDOWS\\system32\\ctfmon.exe' },
  { path: `${HKLM}\\HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0`, name: 'ProcessorNameString', type: 'REG_SZ', data: 'AMD Athlon(tm) 64 Processor 4000+' },
  { path: `${HKLM}\\HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0`, name: '~MHz', type: 'REG_DWORD', data: 2400 },
  { path: 'HKEY_USERS\\.DEFAULT\\Control Panel\\Desktop', name: 'Wallpaper', type: 'REG_SZ', data: '' },
  { path: 'HKEY_CURRENT_CONFIG\\Software\\Fonts', name: 'LogPixels', type: 'REG_DWORD', data: 96 },
];

/** Clés et valeurs ajoutées par l'utilisateur. */
export const useCustomRegistry = createSettingsStore<{ keys: string[]; values: RegistryValue[] }>('mid-2000-pc-registry-v1', { keys: [], values: [] });

const custom = () => useCustomRegistry.getState();
const isSame = (a: Pick<RegistryValue, 'path' | 'name'>, b: Pick<RegistryValue, 'path' | 'name'>) =>
  a.path.toLowerCase() === b.path.toLowerCase() && a.name.toLowerCase() === b.name.toLowerCase();
const isUnder = (path: string, key: string) => `${path}\\`.toLowerCase().startsWith(`${key}\\`.toLowerCase());

/** Stores dont dépend l'affichage du Registre. */
export const REGISTRY_SOURCES = [
  useInputStore, useFolderOptionsStore, useTaskbarSettingsStore, useDisplayStore, useSoundStore, useWebStore,
  useComputerStore, usePowerStore, useNetworkStore, useSecurityStore, useCustomRegistry, useUsersStore,
];

export const allValues = (): RegistryValue[] => {
  const { users } = useUsersStore.getState();
  const values: RegistryValue[] = [
    ...LIVE.map(({ path, name, type, read }) => ({ path, name, type, data: read() })),
    ...FIXED,
    { path: NT, name: 'RegisteredOwner', type: 'REG_SZ', data: users[0]?.name ?? '' },
  ];
  const added = custom().settings.values;
  return [...values.filter((value) => !added.some((other) => isSame(value, other))), ...added];
};

export const valuesOf = (path: string): RegistryValue[] => {
  const values = allValues().filter((value) => value.path === path);
  const byName = values.filter(({ name }) => name !== '').sort((a, b) => a.name.localeCompare(b.name));
  return [values.find(({ name }) => name === '') ?? { path, name: '', type: 'REG_SZ', data: '' }, ...byName];
};

export const childKeys = (path: string): string[] => {
  const paths = [...HIVES, ...custom().settings.keys, ...allValues().map((value) => value.path)];
  const names = paths.filter((other) => other !== path && isUnder(other, path)).map((other) => other.slice(path.length + 1).split('\\')[0]);
  return [...new Set(names)].sort((a, b) => a.localeCompare(b)).map((name) => `${path}\\${name}`);
};

/** Modifie une valeur ; `false` si sa donnée est refusée. */
export const writeValue = (value: RegistryValue): boolean => {
  const live = LIVE.find((other) => isSame(other, value));
  if (live) return live.write(value.data) !== false;
  const values = custom().settings.values.filter((other) => !isSame(other, value));
  custom().change({ values: [...values, value] });
  return true;
};

export const isCustomValue = (value: RegistryValue): boolean => custom().settings.values.some((other) => isSame(other, value));
export const deleteValue = (value: RegistryValue): void =>
  custom().change({ values: custom().settings.values.filter((other) => !isSame(other, value)) });

/** Premier nom libre : « Nouvelle clé n° 1 », « Nouvelle clé n° 2 »... */
export const freeName = (taken: string[], candidate: (attempt: number) => string): string => {
  let attempt = 1;
  while (taken.some((name) => name.toLowerCase() === candidate(attempt).toLowerCase())) attempt += 1;
  return candidate(attempt);
};

export const addKey = (path: string): void => custom().change({ keys: [...custom().settings.keys, path] });

/** Clé faite seulement d'ajouts de l'utilisateur : elle peut être supprimée ou renommée. */
export const isCustomKey = (path: string): boolean =>
  !HIVES.includes(path) && ![...LIVE, ...FIXED].some((value) => isUnder(value.path, path)) && path !== NT;

export const deleteKey = (path: string): void => {
  const { keys, values } = custom().settings;
  custom().change({ keys: keys.filter((key) => !isUnder(key, path)), values: values.filter((value) => !isUnder(value.path, path)) });
};

export const renameKey = (path: string, name: string): string => {
  const next = `${path.slice(0, path.lastIndexOf('\\'))}\\${name}`;
  const move = (other: string) => (isUnder(other, path) ? next + other.slice(path.length) : other);
  const { keys, values } = custom().settings;
  custom().change({ keys: keys.map(move), values: values.map((value) => ({ ...value, path: move(value.path) })) });
  return next;
};

export const formatData = ({ type, data }: Pick<RegistryValue, 'type' | 'data'>): string =>
  type === 'REG_DWORD' ? `0x${Number(data).toString(16).padStart(8, '0')} (${data})` : String(data);

/** Fichier `.reg` d'une clé et de ses sous-clés. */
export const exportKey = (path: string): string => {
  const values = allValues().filter((value) => isUnder(value.path, path));
  const quote = (value: string) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  const sections = [...new Set([path, ...values.map((value) => value.path)])].map((key) => {
    const lines = values
      .filter((value) => value.path === key)
      .map(({ name, type, data }) => `${name ? quote(name) : '@'}=${type === 'REG_DWORD' ? `dword:${Number(data).toString(16).padStart(8, '0')}` : quote(String(data))}`);
    return `[${key}]\n${lines.join('\n')}`;
  });
  return `Windows Registry Editor Version 5.00\n\n${sections.join('\n\n')}\n`;
};

/** Résultat suivant de « Rechercher », après la clé et la valeur courantes. */
export const findNext = (query: string, from: { path: string; name: string | null }): { path: string; name: string | null } | null => {
  const words = query.toLowerCase();
  const visit = (path: string): { path: string; name: string | null }[] => [
    ...(path.split('\\').pop()!.toLowerCase().includes(words) ? [{ path, name: null }] : []),
    ...valuesOf(path)
      .filter((value) => value.name.toLowerCase().includes(words) || String(value.data).toLowerCase().includes(words))
      .map(({ name }) => ({ path, name })),
    ...childKeys(path).flatMap(visit),
  ];
  const everything = HIVES.flatMap(visit);
  const position = everything.findIndex((found) => found.path === from.path && found.name === from.name);
  if (position !== -1) return everything[position + 1] ?? null;
  // Sans résultat courant : le premier qui suit la clé choisie, dans l'ordre de l'arborescence.
  const order = (path: string): string[] => [path, ...childKeys(path).flatMap(order)];
  const keys = HIVES.flatMap(order);
  return everything.find(({ path }) => keys.indexOf(path) >= keys.indexOf(from.path)) ?? null;
};
