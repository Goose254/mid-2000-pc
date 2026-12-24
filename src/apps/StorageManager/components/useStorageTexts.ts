import { useTranslation } from 'react-i18next';
import { fileKind, getBaseName } from '@/common/fs';
import { currentMachine, MachineId } from '@/common/network/machine';
import { hostInfo } from '@/common/network/hosts';
import AudioIcon from '@/assets/icons/audio-file.svg';
import ComputerIcon from '@/assets/icons/my-computer.svg';
import DatabaseIcon from '@/assets/icons/local-disk.svg';
import FileIcon from '@/assets/icons/file-blank.svg';
import FolderIcon from '@/assets/icons/folder.svg';
import ImageIcon from '@/assets/icons/image-file.svg';
import NumberIcon from '@/assets/icons/reg-number.png';
import RootIcon from '@/assets/icons/disk-management.svg';
import TextIcon from '@/assets/icons/reg-string.png';
import TreeIcon from '@/assets/icons/program-folder.svg';
import type { Effect } from '../catalog';
import { labelValues, StorageNode, StoredItem } from '../inventory';

const FILE_ICONS: Partial<Record<string, string>> = { image: ImageIcon, audio: AudioIcon };
const NODE_ICONS: Partial<Record<StorageNode['kind'], string>> = { root: RootIcon, machine: ComputerIcon, database: DatabaseIcon };

export const nodeIcon = ({ kind }: StorageNode): string => NODE_ICONS[kind] ?? FolderIcon;

export const itemIcon = (item: StoredItem): string => {
  if (item.kind === 'tree') return TreeIcon;
  if (item.kind === 'content') return (item.files.length > 0 && FILE_ICONS[fileKind(item.files[0])]) || FileIcon;
  return item.entry.shape === 'number' || item.entry.shape === 'boolean' ? NumberIcon : TextIcon;
};

export const effectOf = (item: StoredItem): Effect => (item.kind === 'setting' ? item.entry.effect : item.kind === 'tree' ? 'disk' : 'content');

/** Noms compréhensibles des éléments et des dossiers, dans la langue du site. */
export const useStorageTexts = () => {
  const { t, i18n } = useTranslation('StorageManager');
  const machineName = (machine: MachineId | null): string => (machine === null ? t('bothMachines') : hostInfo(machine).name);
  const itemName = (item: StoredItem): string => {
    if (item.kind === 'setting') return t(`item.${item.entry.label}`, labelValues(item));
    if (item.kind === 'tree') return t('item.tree');
    return item.files.length > 0 ? [...new Set(item.files.map(getBaseName))].join(', ') : t('item.orphan');
  };
  const nodeName = ({ kind, machine, key, group }: StorageNode): string => {
    if (kind === 'root') return t('node.root');
    if (kind === 'machine') return machine === currentMachine() ? t('node.thisMachine', { name: machineName(machine) }) : machineName(machine);
    if (kind === 'table') return t(`node.${key}`);
    return kind === 'group' ? t(`group.${group}`) : t(`node.${kind}`);
  };
  return { t, i18n, machineName, itemName, nodeName };
};
