/**
 * Suppressions et imports.
 *
 * Les programmes gardent leurs réglages en mémoire et les réécriraient : le
 * disque est figé avant d'y toucher, puis la page se recharge, et les réglages
 * sont remis une dernière fois à leur nouvelle valeur au moment où elle s'en va.
 */
import type { FsNode, PersistedFs } from '@/common/fs';
import { flushFs } from '@/common/fs';
import { attachContents, contentKey, openDiskStorage } from '@/common/fs/diskStorage';
import { protectDisk } from '@/common/fs/persistence';
import { currentMachine, MachineId } from '@/common/network/machine';
import { lockName } from '@/common/network/presence';
import { pointIdOf, RESTORE_INDEX } from './catalog';
import { clearDisk } from './database';
import { ownerOf, SettingItem, StoredItem } from './inventory';
import type { TransferRecord } from './transfer';

/** `null` supprime la clé. */
export type SettingChange = { key: string; value: string | null };
/** `null` efface le disque ; sinon, l'arbre et ses contenus le remplacent. */
type DiskChange = { machine: MachineId; disk: PersistedFs | null };
/** Contenus à retirer, avec les fichiers qui s'en servent. */
type ContentChange = { machine: MachineId; keys: string[] };

export interface Changes {
  settings: SettingChange[];
  disks: DiskChange[];
  contents: ContentChange[];
}

/** La liste des points, sans ceux dont on supprime les données. */
const withoutPoints = (index: SettingItem, removed: number[]): SettingChange[] => {
  try {
    const value = JSON.parse(index.text) as { points: { id: number }[]; undo: { pointId: number } | null };
    const points = value.points.filter(({ id }) => !removed.includes(id));
    const undo = value.undo && points.some(({ id }) => id === value.undo?.pointId) ? value.undo : null;
    return [{ key: index.key, value: JSON.stringify({ ...value, points, undo }) }];
  } catch {
    return [];
  }
};

/** Ce qu'il faut écrire pour supprimer ces éléments sans laisser le reste bancal. */
export const deletionOf = (chosen: StoredItem[], all: StoredItem[]): Changes => {
  const trees = chosen.flatMap((item) => (item.kind === 'tree' ? [item.machine] : []));
  const contents = new Map<MachineId, string[]>();
  chosen.forEach((item) => {
    if (item.kind === 'content' && !trees.includes(item.machine)) contents.set(item.machine, [...(contents.get(item.machine) ?? []), item.key]);
  });

  const settings = new Map<string, string | null>();
  const chosenSettings = chosen.filter((item): item is SettingItem => item.kind === 'setting');
  chosenSettings.forEach(({ key }) => settings.set(key, null));
  const restoring = all.filter((item): item is SettingItem => item.kind === 'setting' && item.entry.group === 'restore');
  restoring
    .filter(({ name }) => name === RESTORE_INDEX)
    .forEach((index) => {
      const points = restoring.filter(({ machine, name }) => machine === index.machine && name !== RESTORE_INDEX);
      if (settings.has(index.key)) points.forEach(({ key }) => settings.set(key, null));
      else {
        const removed = points.filter(({ key }) => settings.has(key)).map(({ name }) => pointIdOf(name)!);
        if (removed.length > 0) withoutPoints(index, removed).forEach(({ key, value }) => settings.set(key, value));
      }
    });

  return {
    settings: [...settings].map(([key, value]) => ({ key, value })),
    disks: trees.map((machine) => ({ machine, disk: null })),
    contents: [...contents].map(([machine, keys]) => ({ machine, keys })),
  };
};

export const importOf = (records: TransferRecord[]): Changes => ({
  settings: records.flatMap((record) => (record.kind === 'setting' ? [{ key: record.key, value: record.value }] : [])),
  disks: records.flatMap((record) =>
    record.kind === 'disk' ? [{ machine: record.machine, disk: attachContents(record.tree, new Map(Object.entries(record.contents))) }] : []
  ),
  contents: [],
});

/** Écrit tout, ou rien : faux si la place manque, et tout est alors comme avant. */
export const writeSettings = (changes: SettingChange[], storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): boolean => {
  const write = ({ key, value }: SettingChange) => (value === null ? storage.removeItem(key) : storage.setItem(key, value));
  const before = changes.map(({ key }) => ({ key, value: storage.getItem(key) }));
  try {
    // Les suppressions d'abord : elles font de la place.
    changes.filter(({ value }) => value === null).forEach(write);
    changes.filter(({ value }) => value !== null).forEach(write);
    return true;
  } catch {
    changes.forEach(({ key }) => storage.removeItem(key));
    before.forEach(write);
    return false;
  }
};

const withoutContents = (disk: PersistedFs, keys: string[]): PersistedFs => {
  const isKept = (node: FsNode): boolean =>
    node.type === 'folder' || [node.content, node.dataUrl].every((text) => !text || !keys.includes(contentKey(text)));
  const prune = <T extends FsNode>(node: T): T =>
    node.type === 'folder' ? { ...node, children: node.children.filter(isKept).map(prune) } : node;
  return {
    ...disk,
    root: prune(disk.root),
    trash: disk.trash.filter(({ node }) => isKept(node)).map((item) => ({ ...item, node: prune(item.node) })),
    ...(disk.media && { media: disk.media.map((medium) => ({ ...medium, root: medium.root && prune(medium.root) })) }),
  };
};

const writeDisk = async (machine: MachineId, change: (stored: PersistedFs) => PersistedFs): Promise<void> => {
  const storage = await openDiskStorage(() => undefined, machine);
  try {
    storage.save(change(storage.stored as PersistedFs));
    if (!(await storage.flush())) throw new Error('Stockage plein');
  } finally {
    storage.close();
  }
};

const changeDisks = async ({ disks, contents }: Changes): Promise<void> => {
  for (const { machine, disk } of disks) await (disk ? writeDisk(machine, () => disk) : clearDisk(machine));
  for (const { machine, keys } of contents) await writeDisk(machine, (stored) => withoutContents(stored, keys));
};

/** Redémarre le simulateur ; `settings` sont remis en place au tout dernier moment. */
export const restart = (settings: SettingChange[] = []): void => {
  // Après les derniers enregistrements de la page, inscrits avant celui-ci.
  window.addEventListener('pagehide', () => void writeSettings(settings, window.localStorage));
  window.addEventListener('beforeunload', (event) => event.stopImmediatePropagation(), true);
  window.location.reload();
};

export type Outcome = 'done' | 'failed' | { inUse: MachineId };

/** Ordinateurs concernés, sauf celui de cette page. */
const othersIn = ({ settings, disks, contents }: Changes): MachineId[] => {
  const machines = [...settings.map(({ key }) => ownerOf(key)?.machine ?? null), ...[...disks, ...contents].map(({ machine }) => machine)];
  return [...new Set(machines)].filter((machine) => machine !== null && machine !== currentMachine()) as MachineId[];
};

/** Applique les changements, puis recharge la page ; `inUse` si l'un des autres ordinateurs est ouvert ailleurs. */
export const applyChanges = async (changes: Changes): Promise<Outcome> => {
  const apply = async (): Promise<Outcome> => {
    await flushFs();
    const before = changes.settings.map(({ key }) => ({ key, value: window.localStorage.getItem(key) }));
    if (!writeSettings(changes.settings, window.localStorage)) return 'failed';
    protectDisk();
    try {
      await changeDisks(changes);
    } catch {
      writeSettings(before, window.localStorage);
      return 'failed';
    }
    restart(changes.settings);
    return 'done';
  };
  const reserve = async ([other, ...others]: MachineId[]): Promise<Outcome> => {
    if (!other) return apply();
    // Sans verrous, rien ne dit si l'autre ordinateur est ouvert : on ne touche pas à ce qui est à lui.
    if (!navigator.locks) return { inUse: other };
    return navigator.locks.request(lockName(other), { ifAvailable: true }, (lock) => (lock ? reserve(others) : { inUse: other })) as Promise<Outcome>;
  };
  return reserve(othersIn(changes));
};
