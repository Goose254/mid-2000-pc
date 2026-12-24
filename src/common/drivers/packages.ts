/** Pilotes que l'on trouve hors de Windows : sur le CD livré avec l'ordinateur, et en téléchargement. */
import { DEVICES } from '../stores/deviceCatalog';
import { createFileNode, createFolderNode } from '../fs/tree';
import type { FsFolderNode, FsNode } from '../fs/types';
import { signatureOf, writeInf } from './inf';

export interface DriverPackage {
  id: string;
  /** Nom du produit dans l'assistant d'installation, et de son dossier. */
  name: string;
  device: 'gpu' | 'sound-card' | 'nic';
  provider: string;
  date: string;
  version: string;
  isSigned: boolean;
  /** Où le programme d'installation décompresse ses fichiers. */
  folder: string;
  inf: string;
  /** Taille du téléchargement, en octets. */
  size: number;
}

const NVIDIA = 'NVIDIA';
const REALTEK = 'Realtek Semiconductor Corp.';

export const PACKAGES: DriverPackage[] = [
  // Le CD de l'ordinateur : les versions déjà installées.
  { id: 'geforce-77.72', name: 'NVIDIA ForceWare 77.72', device: 'gpu', provider: NVIDIA, date: '2005-06-24', version: '7.7.7.2', isSigned: true, folder: 'C:\\NVIDIA\\WinXP\\77.72', inf: 'nv4_disp.inf', size: 18_874_368 },
  { id: 'ac97-5890', name: "Realtek AC'97 A3.76", device: 'sound-card', provider: REALTEK, date: '2005-06-02', version: '5.10.0.5890', isSigned: true, folder: 'C:\\Realtek\\AC97_A376', inf: 'alcxau.inf', size: 15_728_640 },
  { id: 'nforce-lan-482', name: 'NVIDIA nForce Ethernet 4.82', device: 'nic', provider: NVIDIA, date: '2005-06-14', version: '4.8.2.0', isSigned: true, folder: 'C:\\NVIDIA\\nForceWinXP\\4.82', inf: 'nvenetfd.inf', size: 1_153_434 },
  // Les sites de pilotes.
  { id: 'geforce-81.98', name: 'NVIDIA ForceWare 81.98', device: 'gpu', provider: NVIDIA, date: '2005-12-10', version: '8.1.9.8', isSigned: true, folder: 'C:\\NVIDIA\\WinXP\\81.98', inf: 'nv4_disp.inf', size: 21_495_808 },
  { id: 'geforce-84.20', name: 'NVIDIA ForceWare 84.20 beta', device: 'gpu', provider: NVIDIA, date: '2006-02-22', version: '8.4.2.0', isSigned: false, folder: 'C:\\NVIDIA\\WinXP\\84.20', inf: 'nv4_disp.inf', size: 22_020_096 },
  { id: 'ac97-6010', name: "Realtek AC'97 A3.85", device: 'sound-card', provider: REALTEK, date: '2006-01-26', version: '5.10.0.6010', isSigned: true, folder: 'C:\\Realtek\\AC97_A385', inf: 'alcxau.inf', size: 17_825_792 },
  { id: 'nforce-lan-489', name: 'NVIDIA nForce Ethernet 4.89', device: 'nic', provider: NVIDIA, date: '2005-11-11', version: '4.8.9.0', isSigned: true, folder: 'C:\\NVIDIA\\nForceWinXP\\4.89', inf: 'nvenetfd.inf', size: 1_258_291 },
];
export const DISC_PACKAGES = PACKAGES.slice(0, 3);

export const findPackage = (id: string): DriverPackage | undefined => PACKAGES.find((candidate) => candidate.id === id);

/** Contenu d'un fichier de pilote : de quoi le reconnaître au démarrage. */
export const driverStamp = (file: string, version: string): string => `MZ ${file.replace('..\\', '')} ${version}`;

/** Cette bêta-là arrête Windows dès qu'il la charge. */
export const isFaulty = (content: string): boolean => /^MZ nv4_mini\.sys 8\.4\.2\.0$/.test(content);

const CLASS_NAMES = { gpu: 'Display', 'sound-card': 'MEDIA', nic: 'Net' } as const;

/** Un programme d'installation porte, pour tout contenu, le nom et la taille de son pilote. */
const SETUP = 'builtin:driver/';
export const packageOfSetup = (content: string): DriverPackage | undefined => (content.startsWith(SETUP) ? findPackage(content.slice(SETUP.length).split('/')[0]) : undefined);
export const setupContent = ({ id, size }: DriverPackage): string => `${SETUP}${id}/${size}`;

/** Les fichiers d'un pilote, dans un dossier à son nom. */
export const packageFiles = (driver: DriverPackage, now: number): FsNode[] => {
  const device = DEVICES.find(({ id }) => id === driver.device)!;
  const catalog = driver.isSigned ? driver.inf.replace(/\.inf$/, '.cat') : null;
  const inf = writeInf({ ...driver, models: [{ name: device.name, hardwareId: device.hardwareId.split('&').slice(0, 2).join('&') }], files: device.files, catalog }, CLASS_NAMES[driver.device]);
  const share = Math.round((driver.size * 0.8) / device.files.length);
  return [
    createFileNode(driver.inf, inf, now),
    ...(catalog ? [createFileNode(catalog, signatureOf(inf), now)] : []),
    ...device.files.map((file) => ({ ...createFileNode(file.replace('..\\', ''), driverStamp(file, driver.version), now), size: share })),
  ];
};

export const setupFile = (driver: DriverPackage, name: string, now: number): FsNode => createFileNode(name, setupContent(driver), now);

/** « Pilotes et utilitaires », le CD livré avec l'ordinateur. */
export const driversDisc = (now: number): FsFolderNode => ({
  ...createFolderNode('', now),
  label: 'PILOTES',
  children: DISC_PACKAGES.map((driver) => ({
    ...createFolderNode({ gpu: 'VIDEO', 'sound-card': 'AUDIO', nic: 'RESEAU' }[driver.device], now),
    children: [setupFile(driver, 'SETUP.EXE', now), ...packageFiles(driver, now)],
  })),
});
