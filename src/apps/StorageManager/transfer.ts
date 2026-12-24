/** Le fichier d'export : un JSON dont chaque élément est revérifié à la relecture. */
import type { PersistedFs } from '@/common/fs';
import { contentKey } from '@/common/fs/diskStorage';
import { deserializeFs } from '@/common/fs/persistence';
import { MACHINES, MachineId } from '@/common/network/machine';
import { hasOwn, hasShape } from './catalog';
import { inspectTree } from './database';
import { ownerOf, StoredItem, TreeItem } from './inventory';

const FORMAT = 'mid-2000-pc/storage';
const VERSION = 1;

export interface SettingRecord {
  kind: 'setting';
  /** Clé exacte, avec le préfixe de l'ordinateur. */
  key: string;
  value: string;
}

export interface DiskRecord {
  kind: 'disk';
  machine: MachineId;
  tree: PersistedFs;
  contents: Record<string, string>;
}

export type TransferRecord = SettingRecord | DiskRecord;

interface TransferFile {
  format: string;
  version: number;
  exportedAt: string;
  /** Empreinte des éléments : un fichier coupé ou retouché est refusé. */
  checksum: string;
  items: TransferRecord[];
}

/** Ce qui s'exporte d'un choix d'éléments : un disque entier par ordinateur, et les réglages durables. */
export const recordsOf = (items: StoredItem[]): TransferRecord[] => [
  ...items
    .filter((item): item is TreeItem => item.kind === 'tree')
    .map(({ machine, disk }): DiskRecord => ({ kind: 'disk', machine, tree: disk.tree!, contents: Object.fromEntries(disk.contents) })),
  ...items.flatMap((item): SettingRecord[] => (item.kind === 'setting' && !item.entry.isTransient ? [{ kind: 'setting', key: item.key, value: item.text }] : [])),
];

const checksumOf = (items: unknown): string => contentKey(JSON.stringify(items));

export const writeTransfer = (items: TransferRecord[], now = new Date()): string =>
  JSON.stringify({ format: FORMAT, version: VERSION, exportedAt: now.toISOString(), checksum: checksumOf(items), items } satisfies TransferFile, null, 1);

export type TransferError = 'unreadable' | 'foreign' | 'version' | 'damaged' | 'empty' | 'unknownItem' | 'duplicate' | 'badValue' | 'badDisk';

export type TransferResult = { records: TransferRecord[]; exportedAt: Date } | { error: TransferError; item?: string };

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
/** Un objet qui a exactement ces champs. */
const hasOnly = (value: unknown, fields: string[]): value is Json =>
  isObject(value) && Object.keys(value).length === fields.length && fields.every((field) => hasOwn(value, field));

const checkSetting = (record: Json): TransferError | null => {
  if (!hasOnly(record, ['kind', 'key', 'value']) || typeof record.key !== 'string' || typeof record.value !== 'string') return 'unknownItem';
  const owner = ownerOf(record.key);
  if (!owner || owner.entry.isTransient) return 'unknownItem';
  return hasShape(owner.entry, record.value) ? null : 'badValue';
};

const checkDisk = (record: Json): TransferError | null => {
  const { machine, tree, contents } = record;
  if (!hasOnly(record, ['kind', 'machine', 'tree', 'contents']) || typeof machine !== 'string' || !hasOwn(MACHINES, machine)) return 'unknownItem';
  const disk = deserializeFs(JSON.stringify(tree));
  if (!disk || !isObject(contents)) return 'badDisk';
  const isIntact = Object.entries(contents).every(([key, text]) => typeof text === 'string' && contentKey(text) === key);
  const isWhole = [...inspectTree(disk).users.keys()].every((key) => hasOwn(contents, key));
  return isIntact && isWhole ? null : 'badDisk';
};

const nameOf = (record: Json): string => String(record.key ?? record.machine ?? '');

/** Relit un export ; la moindre anomalie le fait refuser en entier. */
export const readTransfer = (text: string): TransferResult => {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { error: 'unreadable' };
  }
  if (!isObject(file) || file.format !== FORMAT) return { error: 'foreign' };
  if (file.version !== VERSION) return { error: 'version' };
  const { exportedAt, checksum, items } = file;
  const date = new Date(typeof exportedAt === 'string' ? exportedAt : NaN);
  if (!hasOnly(file, ['format', 'version', 'exportedAt', 'checksum', 'items']) || !Array.isArray(items) || Number.isNaN(date.getTime()) || checksum !== checksumOf(items)) {
    return { error: 'damaged' };
  }
  if (items.length === 0) return { error: 'empty' };
  const seen = new Set<string>();
  for (const record of items as unknown[]) {
    if (!isObject(record)) return { error: 'unknownItem' };
    const item = nameOf(record);
    const error = record.kind === 'setting' ? checkSetting(record) : record.kind === 'disk' ? checkDisk(record) : 'unknownItem';
    if (error) return { error, item };
    const id = `${record.kind}:${item}`;
    if (seen.has(id)) return { error: 'duplicate', item };
    seen.add(id);
  }
  return { records: items as TransferRecord[], exportedAt: date };
};
