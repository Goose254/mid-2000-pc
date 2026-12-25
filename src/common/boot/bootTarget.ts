/**
 * Amorçage : ce que l'ordinateur trouve sur chaque lecteur, dans l'ordre du
 * Setup, et ce qui l'empêche de démarrer. Fonctions pures.
 */
import type { BootDevice } from '../bios/cmos';
import { BOOT_INI_PATH } from '../bootIni';
import { FsFolderNode, FsMedium, FsNode, isKolibriDisk, mediumIn, resolveNode, splitPath } from '../fs';

/** Un des systèmes d'exploitation que liste `boot.ini`. */
export interface BootSystem {
  name: string;
  partition: number;
  /** `\WINDOWS` */
  folder: string;
  /** `/SAFEBOOT`, `/NOGUIBOOT`... */
  flags: string[];
}

export interface BootList {
  systems: BootSystem[];
  /** Système choisi d'avance. */
  index: number;
  /** Secondes avant de le démarrer. */
  timeout: number;
  /** Faux si `boot.ini` manque ou ne se lit pas : Windows cherche alors dans `\WINDOWS`. */
  isValid: boolean;
}

export type BootFailure = 'noDisk' | 'ntldrFat' | 'ntldrNtfs' | 'ntdetect' | 'kernel' | 'hal' | 'registry';

export type BootStep =
  | { kind: 'dos' }
  /** La disquette de Julien : un autre système, pour de vrai. */
  | { kind: 'kolibri' }
  /** Le CD de Windows ; il n'attend pas de touche si le disque dur est vide. */
  | { kind: 'disc'; asksKey: boolean }
  | { kind: 'windows'; list: BootList }
  | { kind: 'failure'; failure: BootFailure };

export interface BootDisk {
  root: FsFolderNode;
  media: FsMedium[];
}

/** Élément d'un volume, `null` s'il n'existe pas. */
const nodeAt = (volume: FsFolderNode, path: string): FsNode | null => resolveNode(volume, path.split('\\').filter(Boolean));
const hasFile = (volume: FsFolderNode, path: string): boolean => nodeAt(volume, path)?.type === 'file';

const FALLBACK: BootSystem = { name: 'Windows', partition: 1, folder: '\\WINDOWS', flags: [] };

export const parseBootIni = (content: string): BootList => {
  const lines = content.split(/\r?\n/).map((line) => line.trim());
  const start = lines.findIndex((line) => /^\[operating systems\]$/i.test(line));
  const systems = (start < 0 ? [] : lines.slice(start + 1)).flatMap((line): BootSystem[] => {
    const [, partition, folder, name, options] = line.match(/^multi\(\d+\)disk\(\d+\)rdisk\(\d+\)partition\((\d+)\)(\\[^=]*)="([^"]*)"(.*)$/i) ?? [];
    return folder ? [{ name, partition: Number(partition), folder, flags: options.toUpperCase().match(/\/\S+/g) ?? [] }] : [];
  });
  if (systems.length === 0) return { systems: [FALLBACK], index: 0, timeout: 0, isValid: false };
  const chosen = content.match(/^\s*default=.*partition\((\d+)\)(\\.*?)\s*$/im);
  const index = systems.findIndex(({ partition, folder }) => chosen && Number(chosen[1]) === partition && folder.toLowerCase() === chosen[2].toLowerCase());
  return { systems, index: Math.max(0, index), timeout: Number(content.match(/^\s*timeout=(\d+)/im)?.[1] ?? 30), isValid: true };
};

const floppyStep = (medium: FsMedium | null): BootStep | null => {
  // Jamais formatée : le BIOS n'y voit pas de secteur de démarrage, et passe au suivant.
  if (!medium?.root) return null;
  if (isKolibriDisk(medium)) return { kind: 'kolibri' };
  const isSystem = ['IO.SYS', 'MSDOS.SYS', 'COMMAND.COM'].every((name) => hasFile(medium.root!, name));
  return isSystem ? { kind: 'dos' } : { kind: 'failure', failure: 'ntldrFat' };
};

const hardDiskStep = (root: FsFolderNode): BootStep | null => {
  if (root.fileSystem === 'none') return null;
  if (!hasFile(root, 'NTLDR')) return { kind: 'failure', failure: root.fileSystem === 'FAT32' ? 'ntldrFat' : 'ntldrNtfs' };
  if (!hasFile(root, 'NTDETECT.COM')) return { kind: 'failure', failure: 'ntdetect' };
  const { segments } = splitPath(BOOT_INI_PATH);
  const file = resolveNode(root, segments);
  return { kind: 'windows', list: parseBootIni(file?.type === 'file' ? file.content : '') };
};

/** Ce que donne un lecteur ; `null` s'il n'y a rien à y démarrer. */
export const bootStep = (device: BootDevice, { root, media }: BootDisk): BootStep | null => {
  if (device === 'Floppy') return floppyStep(mediumIn(media, 'A:'));
  if (device === 'HDD-0') return hardDiskStep(root);
  return mediumIn(media, 'D:')?.kind === 'system' ? { kind: 'disc', asksKey: root.fileSystem !== 'none' } : null;
};

/** Fichier sans lequel le système choisi ne se charge pas. */
export const systemFailure = (root: FsFolderNode, { partition, folder }: BootSystem): BootFailure | null => {
  if (partition !== 1 || nodeAt(root, folder)?.type !== 'folder') return 'hal';
  if (!hasFile(root, `${folder}\\system32\\ntoskrnl.exe`)) return 'kernel';
  if (!hasFile(root, `${folder}\\system32\\hal.dll`)) return 'hal';
  return hasFile(root, `${folder}\\system32\\config\\system`) ? null : 'registry';
};

/** Programmes dont l'absence arrête Windows par un écran bleu, une fois son logo affiché. */
const CRITICAL = ['smss.exe', 'csrss.exe', 'winlogon.exe', 'services.exe', 'lsass.exe'];

export const missingProcess = (root: FsFolderNode): string | null =>
  CRITICAL.find((name) => !hasFile(root, `WINDOWS\\system32\\${name}`)) ?? null;
