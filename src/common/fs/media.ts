/**
 * Disquettes, CD et clé USB : ce qu'on glisse dans les lecteurs `A:`, `D:` et
 * `E:`. Fonctions pures ; le store (`fsStore.ts`) garde la boîte de disques et
 * ce qui est inséré.
 */
import { driversDisc } from '../drivers/packages';
import { DRIVE, DriveLetter, NetworkLetter, SEPARATOR, splitPath, Volume } from './paths';
import { BOOT_FILES, SYSTEM32 } from './systemFiles';
import { findShares, sameName } from './shares';
import { byteLength, createFileNode, createFolderNode, resolveNode } from './tree';
import type { FsFolderNode, FsMedium, FsNode, MediumKind, NetworkDisk } from './types';

export const DRIVE_OF: Record<MediumKind, DriveLetter> = { floppy: 'A:', usb: 'E:', system: 'D:', drivers: 'D:', audio: 'D:', cdr: 'D:', cdrw: 'D:' };

export const FLOPPY_BYTES = 1_457_664;
const CD_BYTES = 700 * 1024 ** 2;
const USB_BYTES = 128 * 1024 ** 2;

/** Place prise sur le disque : un fichier occupe des blocs entiers. */
const BLOCK = 512;
export const occupiedBytes = (node: FsNode): number =>
  node.type === 'file' ? Math.ceil(node.size / BLOCK) * BLOCK : node.children.reduce((sum, child) => sum + occupiedBytes(child), 0);

/** Fichiers de la disquette de KolibriOS : leur contenu n'en est que le nom, les octets viennent du site. */
export const KOLIBRI = 'builtin:kolibri/';

/** Premiers octets d'un programme de KolibriOS, et d'une photo. */
const PROGRAM_BYTES = 'KPCK\u0004\u0017\u0000\u0000\u0002\u0000\u0000\u0000]\u0000\u0000@\u0000MENUET01Ï\u0013ÿ·\u000eÈ\u0005Ýö\u0011Ñ‹Zø¾ƒ\u0007';
const PICTURE_BYTES = 'ÿØÿà\u0000\u0010JFIF\u0000\u0001\u0001\u0001\u0000H\u0000H\u0000\u0000ÿÛ\u0000C\u0000\u0005\u0003\u0004\u0004';

/** Ce qu'un éditeur de texte montre d'un fichier : du charabia, si ses octets sont restés sur le site et que son contenu n'est que son nom. */
export const shownText = (content: string): string => (!content.startsWith('builtin:') ? content : content.startsWith(KOLIBRI) ? PROGRAM_BYTES : PICTURE_BYTES);

/** Disquette d'où démarre KolibriOS : son noyau y est, et c'est bien le sien. */
export const isKolibriDisk = ({ root }: FsMedium): boolean => {
  const kernel = root && resolveNode(root, ['KERNEL.MNT']);
  return kernel?.type === 'file' && kernel.content.startsWith(`${KOLIBRI}KERNEL.MNT/`);
};

export const isRecordable = ({ kind }: FsMedium): boolean => kind === 'cdr' || kind === 'cdrw';

/** Fichiers copiés vers un CD, mais pas encore gravés. */
export const pendingFiles = (medium: FsMedium | null): FsNode[] =>
  medium && isRecordable(medium) ? (medium.root?.children.filter(({ pending }) => pending) ?? []) : [];

export const mediumIn = (media: FsMedium[], drive: Volume): FsMedium | null =>
  media.find(({ kind, isInserted }) => isInserted && DRIVE_OF[kind] === drive) ?? null;

/** Ce qu'il faut pour trouver un fichier, où qu'il soit. */
export type AnyDisk = {
  root: FsFolderNode;
  media: FsMedium[];
  network?: NetworkDisk;
  /** Lecteurs que Windows ne voit pas : leur matériel est désactivé, ou sans pilote. */
  offline?: DriveLetter[];
};

const isLocal = (drive: Volume): drive is DriveLetter => ['A:', 'C:', 'D:', 'E:'].includes(drive);

/** Partage où mène un chemin du réseau, qu'il commence par un ordinateur ou par la lettre d'un lecteur réseau. */
export const shareRoot = (disk: AnyDisk, path: string): FsFolderNode | null => {
  const { drive } = splitPath(path);
  const { network } = disk;
  if (!network || isLocal(drive)) return null;
  if (!drive.startsWith(SEPARATOR)) {
    const target = network.drives[drive as NetworkLetter];
    return target ? shareRoot(disk, target) : null;
  }
  const [host, share] = drive.slice(2).split(SEPARATOR);
  // Les partages de cet ordinateur sont sur son propre disque.
  const folders = network.selfNames.some((name) => sameName(name, host))
    ? findShares(disk.root).map(({ folder }) => folder)
    : network.names.some((name) => sameName(name, host)) ? network.shares : [];
  return folders.find((folder) => folder.share && sameName(folder.share.name, share)) ?? null;
};

/** Racine du volume qui porte un chemin ; `null` si le lecteur est vide, son disque jamais formaté ou l'ordinateur éteint. */
export const volumeRoot = (disk: AnyDisk, path: string): FsFolderNode | null => {
  const { drive } = splitPath(path);
  if (!isLocal(drive)) {
    const share = shareRoot(disk, path);
    const target = disk.network?.drives[drive as NetworkLetter];
    if (!share || !target) return share;
    const folder = resolveNode(share, splitPath(target).segments);
    return folder?.type === 'folder' ? folder : null;
  }
  if (disk.offline?.includes(drive)) return null;
  return drive === DRIVE ? disk.root : mediumIn(disk.media, drive)?.root ?? null;
};

/** Un lecteur amovible, ou un dossier du réseau, n'a pas de Corbeille : ce qu'on y supprime est perdu. */
export const isRemovable = (path: string): boolean => {
  try {
    return splitPath(path).drive !== DRIVE;
  } catch {
    return false;
  }
};

export const emptyVolume = (now: number, label = ''): FsFolderNode => ({ ...createFolderNode('', now), ...(label && { label }) });

const folder = (name: string, now: number, children: FsNode[]): FsFolderNode => ({ ...createFolderNode(name, now), children });

/** Fichier du CD de Windows : seule sa taille compte, on ne l'ouvre pas. */
const stub = (name: string, size: number, now: number): FsNode => ({ ...createFileNode(name, '', now), size });

const README = `<html><head><title>Windows XP</title></head><body>
<h1>Notes de publication</h1>
<p>Ce CD contient les fichiers d'installation de Windows XP Professionnel, Service Pack 3.</p>
<p>Pour installer Windows ou réparer un ordinateur qui ne démarre plus, démarrez l'ordinateur à partir
de ce CD. Pour ajouter ou retirer des composants, ouvrez Ajout/Suppression de programmes dans le
Panneau de configuration.</p>
</body></html>`;

/** `hal.dll` est rangé sur le CD, compressé, sous le nom `HAL.DL_`. */
export const compressedName = (name: string): string => name.toUpperCase().replace(/.$/, '_');

/** Le CD d'installation, tel que l'Explorateur le montre. */
const systemDisc = (now: number): FsFolderNode => ({
  ...emptyVolume(now, 'GRTMPVOL_FR'),
  children: [
    folder('DOCS', now, []),
    folder('DOTNETFX', now, [stub('DOTNETFX.EXE', 24_265_736, now)]),
    folder('I386', now, [
      ...Object.entries(SYSTEM32).map(([name, size]) => stub(compressedName(name), Math.round(size * 0.45), now)),
      ...Object.entries(BOOT_FILES).map(([name, size]) => stub(name, size, now)),
      stub('TXTSETUP.SIF', 461_178, now), stub('DRIVER.CAB', 63_580_612, now), stub('SP3.CAB', 20_056_462, now),
    ]),
    folder('SUPPORT', now, [folder('TOOLS', now, [stub('SUPTOOLS.MSI', 1_054_208, now), stub('SUPPORT.CAB', 4_286_542, now)])]),
    folder('VALUEADD', now, [folder('3RDPARTY', now, []), folder('MSFT', now, [])]),
    createFileNode('AUTORUN.INF', '[AutoRun]\r\nopen=setup.exe\r\nicon=setup.exe,0\r\n', now),
    createFileNode('LISEZMOI.HTM', README, now),
    stub('SETUP.EXE', 2_584_576, now),
    createFileNode('WIN51', 'Windows', now),
    createFileNode('WIN51IP', 'Windows', now),
    createFileNode('WIN51IP.SP3', 'Windows', now),
  ],
});

/** CD pressé : son contenu ne change pas, et il est plein. */
export const isPressed = ({ kind }: FsMedium): boolean => kind === 'system' || kind === 'drivers' || kind === 'audio';

const driversMedium = (now: number): FsMedium => ({ id: 'cd-drivers', kind: 'drivers', capacity: CD_BYTES, root: driversDisc(now), isInserted: false });

/** Les CD livrés avec l'ordinateur ne se modifient pas : une nouvelle version du site les remplace, ou les ajoute. */
export const refreshDiscs = (media: FsMedium[], now: number): FsMedium[] => {
  const refreshed = media.map((medium) =>
    medium.kind === 'system' ? { ...medium, root: systemDisc(now) } : medium.kind === 'drivers' ? { ...medium, root: driversDisc(now) } : medium
  );
  if (refreshed.some(({ kind }) => kind === 'drivers')) return refreshed;
  const index = refreshed.findIndex(({ kind }) => kind === 'system') + 1;
  return [...refreshed.slice(0, index), driversMedium(now), ...refreshed.slice(index)];
};

const audioDisc = (tracks: string[], now: number): FsFolderNode => ({
  ...emptyVolume(now),
  children: tracks.map((track, index) => ({ ...createFileNode(`Piste${String(index + 1).padStart(2, '0')}.cda`, `builtin:${track}`, now), size: 44 })),
});

const homework = (now: number): FsFolderNode => ({
  ...emptyVolume(now, 'EXPOSE'),
  children: [
    createFileNode('Plan de l\'exposé.txt', 'LES VOLCANS\r\n\r\n1. Comment naît un volcan ?\r\n2. Les deux grands types d\'éruption\r\n3. Vivre au pied d\'un volcan\r\n\r\nÀ rendre lundi. Penser aux images !\r\n', now),
    createFileNode('À faire.txt', '- finir la partie 2\r\n- imprimer chez Mamie (plus d\'encre)\r\n- NE PAS enlever la disquette pendant que ça gratte\r\n', now),
  ],
});

const usbKey = (now: number): FsFolderNode => ({
  ...emptyVolume(now, 'CLE USB'),
  children: [
    folder('Photos', now, ['Coucher de soleil', 'Nénuphars'].map((name, index) => createFileNode(`${name}.jpg`, `builtin:${['sunset', 'water-lilies'][index]}`, now))),
    createFileNode('Lisez-moi.txt', 'Clé de 128 Mo. Si vous la trouvez, merci de la rendre à son propriétaire !\r\n', now),
  ],
});

/** La boîte de disques d'un PC neuf. */
export const createMedia = (now: number, tracks: string[]): FsMedium[] => {
  const medium = (id: string, kind: MediumKind, capacity: number, root: FsFolderNode | null): FsMedium => ({ id, kind, capacity, root, isInserted: false });
  return [
    medium('floppy-homework', 'floppy', FLOPPY_BYTES, homework(now)),
    medium('floppy-new', 'floppy', FLOPPY_BYTES, null),
    medium('cd-system', 'system', CD_BYTES, systemDisc(now)),
    driversMedium(now),
    medium('cd-music', 'audio', CD_BYTES, audioDisc(tracks, now)),
    medium('cd-r', 'cdr', CD_BYTES, emptyVolume(now)),
    medium('cd-rw', 'cdrw', CD_BYTES, emptyVolume(now)),
    medium('usb-key', 'usb', USB_BYTES, usbKey(now)),
  ];
};

/** Nom de volume accepté par un lecteur : 11 caractères en FAT, 16 sur un CD. */
export const isValidLabel = (label: string, kind: MediumKind | 'disk'): boolean =>
  byteLength(label) <= (kind === 'floppy' || kind === 'usb' ? 11 : kind === 'disk' ? 32 : 16) && !/[*?/\\|.,;:+=[\]<>"]/.test(label);
