import { createSettingsStore } from './settingsStore';

/** Internet et le courrier : épinglés d'office, ce ne sont pas des raccourcis. */
export type StartMenuClient = 'internet' | 'mail';

export interface StartMenuItems {
  /** En haut de la colonne de gauche : programme de Windows, ou chemin d'un raccourci. */
  pinned: string[];
  /** Programmes fréquents, dessous. */
  frequent: string[];
  /** Ordre choisi par « Trier par nom », menu par menu ; les nouveaux venus se mettent à la fin. */
  order: Record<string, string[]>;
  /** Raccourci sur le disque de chaque entrée de Windows ; effacé, l'entrée disparaît. */
  files: Record<string, string>;
}

export const useStartMenuItemsStore = createSettingsStore<StartMenuItems>('mid-2000-pc-start-menu-v1', {
  pinned: ['internet', 'mail'],
  frequent: ['notepad.exe', 'calc.exe', 'winmine.exe', 'taskmgr.exe', 'wmplayer.exe', 'tourstart.exe'],
  order: {},
  files: {},
});

const change = (changes: Partial<StartMenuItems>): void => useStartMenuItemsStore.getState().change(changes);

export const pinItem = (id: string): void => {
  const { pinned } = useStartMenuItemsStore.getState().settings;
  if (!pinned.includes(id)) change({ pinned: [...pinned, id] });
};

export const unpinItem = (id: string): void =>
  change({ pinned: useStartMenuItemsStore.getState().settings.pinned.filter((other) => other !== id) });

/** « Supprimer de cette liste » : épinglé ou fréquent, le programme quitte la colonne. */
export const unlistItem = (id: string): void => {
  const { pinned, frequent } = useStartMenuItemsStore.getState().settings;
  change({ pinned: pinned.filter((other) => other !== id), frequent: frequent.filter((other) => other !== id) });
};

/** Case « Internet » ou « Courrier électronique » des propriétés : ils se placent toujours en tête. */
export const showClient = (client: StartMenuClient, isShown: boolean): void => {
  const { pinned } = useStartMenuItemsStore.getState().settings;
  const shown = (['internet', 'mail'] as const).filter((id) => (id === client ? isShown : pinned.includes(id)));
  change({ pinned: [...shown, ...pinned.filter((id) => id !== 'internet' && id !== 'mail')] });
};

export const setMenuOrder = (menu: string, ids: string[]): void =>
  change({ order: { ...useStartMenuItemsStore.getState().settings.order, [menu]: ids } });

/** Un raccourci ou un dossier a changé de nom : il garde sa place partout, son contenu aussi. */
export const followRename = (from: string, to: string): void => {
  const { pinned, frequent, order, files } = useStartMenuItemsStore.getState().settings;
  const movedPath = (path: string): string | null => {
    if (path.toLowerCase() === from.toLowerCase()) return to;
    return path.toLowerCase().startsWith(`${from.toLowerCase()}\\`) ? to + path.slice(from.length) : null;
  };
  const moved = (id: string): string => movedPath(files[id] ?? id) ?? id;
  change({
    pinned: pinned.map(moved),
    frequent: frequent.map(moved),
    order: Object.fromEntries(Object.entries(order).map(([menu, ids]) => [moved(menu), ids.map(moved)])),
  });
};
