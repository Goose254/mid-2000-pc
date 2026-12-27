/**
 * Fichiers de Windows : les programmes de la simulation et quelques fichiers
 * que l'on s'attend à trouver dans `C:\WINDOWS`. Supprimés, ils manquent pour
 * de bon : l'ordinateur peut ne plus démarrer (`common/boot`), et c'est le CD de
 * Windows qui les remet.
 */
import { styleContent, VISUAL_STYLES } from '../visualStyles/catalog';
import { DEVICES } from '../stores/deviceCatalog';
import { createFileNode, createFolderNode, findChild } from './tree';
import type { MachineId } from '../network/machine';
import { FsFolderNode, FsNode } from './types';

/** Taille vraisemblable de chaque fichier, en octets : leur contenu n'est pas reproduit. */
export const SYSTEM32: Record<string, number> = {
  'access.cpl': 68608,
  'appwiz.cpl': 549888,
  'calc.exe': 115200,
  'charmap.exe': 80384,
  'checkers.exe': 80896,
  'cleanmgr.exe': 143360,
  'clipbrd.exe': 104448,
  'cmd.exe': 402944,
  'compmgmt.msc': 38509,
  'control.exe': 8192,
  'csrss.exe': 6144,
  'desk.cpl': 135168,
  'devmgmt.msc': 33464,
  'dfrg.msc': 41397,
  'dialer.exe': 516608,
  'dxdiag.exe': 1154048,
  'eventvwr.msc': 56978,
  'firewall.cpl': 80384,
  'freecell.exe': 55296,
  'hal.dll': 134400,
  'homepcs.exe': 71680,
  'inetcpl.cpl': 358400,
  'intl.cpl': 129536,
  'joy.cpl': 68608,
  'kernel32.dll': 989696,
  'lsass.exe': 13312,
  'magnify.exe': 72704,
  'main.cpl': 187904,
  'mmsys.cpl': 618496,
  'mshearts.exe': 126976,
  'mspaint.exe': 343040,
  'mstsc.exe': 677888,
  'narrator.exe': 53760,
  'notepad.exe': 70656,
  'ntdll.dll': 712704,
  'ntoskrnl.exe': 2188928,
  'nusrmgr.cpl': 257024,
  'osk.exe': 215552,
  'perfmon.msc': 34871,
  'powercfg.cpl': 114688,
  'reversi.exe': 64000,
  'services.exe': 110592,
  'services.msc': 33464,
  'shell32.dll': 8461312,
  'shimgvw.dll': 1085440,
  'smss.exe': 50688,
  'sndrec32.exe': 138752,
  'sndvol32.exe': 146432,
  'sol.exe': 56832,
  'spider.exe': 526336,
  'sysdm.cpl': 300544,
  'taskmgr.exe': 139264,
  'timedate.cpl': 94208,
  'user32.dll': 578560,
  'winlogon.exe': 512000,
  'winmine.exe': 119808,
  'winver.exe': 5632,
  'wscui.cpl': 148480,
  'wuaucpl.cpl': 162304,
};

/** Programmes de `system32` dont Windows se passe très bien. */
const PROGRAMS = { 'mstask.exe': 281600, 'stormgmt.msc': 33464, 'tourstart.exe': 1217024 };

/** Le Registre : une ruche par fichier. */
const REGISTRY_FILES = { default: 262144, SAM: 262144, SECURITY: 262144, software: 9437184, system: 2621440 };

/** À la racine de `C:`, cachés : ce que lit l'ordinateur avant Windows. */
export const BOOT_FILES: Record<string, number> = { NTLDR: 252240, 'NTDETECT.COM': 47564 };

/** Fichiers sans lesquels Windows ne démarre plus, en minuscules. */
const VITAL = new Set([
  ...[...Object.keys(BOOT_FILES), 'boot.ini'].map((name) => `c:\\${name}`),
  ...Object.keys(SYSTEM32).map((name) => `c:\\windows\\system32\\${name}`),
  ...Object.keys(REGISTRY_FILES).map((name) => `c:\\windows\\system32\\config\\${name}`),
].map((path) => path.toLowerCase()));
export const isSystemFile = (path: string): boolean => VITAL.has(path.toLowerCase());

const DRIVER_FILES = { hosts: 734, services: 7116 };

/** Sons de `C:\WINDOWS\Media` : leur nom dans `playSound`, et leur taille. */
const SYSTEM_SOUNDS: Record<string, [sound: string, size: number]> = {
  'chimes.wav': ['chimes', 55776],
  'chord.wav': ['chord', 97016],
  'ding.wav': ['ding-classic', 80856],
  'notify.wav': ['notify-classic', 119384],
  'recycle.wav': ['recycle-classic', 25434],
  'ringin.wav': ['ring-in-classic', 10026],
  'ringout.wav': ['ring-out-classic', 5212],
  'tada.wav': ['tada', 171100],
  'Windows XP Alarme batterie.wav': ['criticalBattery', 36910],
  'Windows XP Appel entrant.wav': ['ring-in', 38930],
  'Windows XP Appel sortant.wav': ['ring-out', 22070],
  'Windows XP Arrêt critique.wav': ['error', 39382],
  'Windows XP Arrêt du système.wav': ['shutdown', 282608],
  'Windows XP Avertir.wav': ['mail', 48988],
  'Windows XP Barre d\'informations.wav': ['information-bar', 20336],
  'Windows XP Batterie déchargée.wav': ['lowBattery', 53864],
  'Windows XP Commande de menu.wav': ['menu-command', 1404],
  'Windows XP Corbeille.wav': ['recycle', 22816],
  'Windows XP Démarrage.wav': ['startup', 424644],
  'Windows XP Ding.wav': ['ding', 17132],
  'Windows XP Échec d\'un matériel.wav': ['deviceFail', 36614],
  'Windows XP Erreur.wav': ['asterisk', 44136],
  'Windows XP Exclamation.wav': ['exclamation', 42576],
  'Windows XP Fenêtre publicitaire intempestive bloquée.wav': ['pop-up-blocked', 29444],
  'Windows XP Fermeture de session.wav': ['logoff', 179704],
  'Windows XP Impression terminée.wav': ['print-complete', 43762],
  'Windows XP Infobulle.wav': ['balloon', 6400],
  'Windows XP Insertion d\'un matériel.wav': ['deviceConnect', 36636],
  'Windows XP Menu Démarrer.wav': ['navigate', 2202],
  'Windows XP Ouverture de session.wav': ['logon', 190208],
  'Windows XP Réduire.wav': ['minimize', 22580],
  'Windows XP Restaurer.wav': ['restore', 19458],
  'Windows XP Son par défaut.wav': ['default', 24530],
  'Windows XP Suppression d\'un matériel.wav': ['deviceDisconnect', 36538],
};
const MEDIA_FILES = Object.fromEntries(Object.entries(SYSTEM_SOUNDS).map(([name, [, size]]) => [name, size]));

const HOSTS = [
  '# Copyright (c) 1993-1999 Microsoft Corp.',
  '#',
  '# Correspondances entre adresses IP et noms d\'hôtes.',
  '',
  '127.0.0.1       localhost',
].join('\r\n');

export const BOOT_INI = [
  '[boot loader]',
  'timeout=30',
  'default=multi(0)disk(0)rdisk(0)partition(1)\\WINDOWS',
  '[operating systems]',
  'multi(0)disk(0)rdisk(0)partition(1)\\WINDOWS="Microsoft Windows XP" /noexecute=optin /fastdetect',
].join('\r\n');

interface FolderSpec {
  folders?: Record<string, FolderSpec>;
  files?: Record<string, number>;
}

/** Fichiers des pilotes installés, dans `drivers` ou juste au-dessus ; leur taille est vraisemblable. */
const deviceFiles = (isAbove: boolean): Record<string, number> =>
  Object.fromEntries(
    DEVICES.flatMap(({ files }) => files)
      .filter((file) => file.startsWith('..\\') === isAbove)
      .map((file) => [file.replace('..\\', ''), 4096 * (6 + ([...file].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 60))])
  );

/** Luna, et les styles que Microsoft a signés, prêts à servir. */
const SIGNED_STYLES = VISUAL_STYLES.filter(({ isSigned }) => isSigned);
const THEME_FOLDERS: Record<string, FolderSpec> = {
  Luna: { files: { 'luna.msstyles': 4190352 } },
  ...Object.fromEntries(SIGNED_STYLES.map(({ file, size }) => [file.replace('.msstyles', ''), { files: { [file]: size } }])),
};

const SYSTEM_TREE: FolderSpec = {
  folders: {
    'Documents and Settings': {
      folders: { Utilisateur: { folders: { 'Menu Démarrer': { folders: { Programmes: { folders: { Démarrage: {} } } } } } } },
    },
    'Program Files': {
      folders: {
        'Internet Explorer': { files: { 'iexplore.exe': 93184 } },
        'Common Files': { folders: { 'Microsoft Shared': { folders: { MSInfo: { files: { 'msinfo32.exe': 40448 } } } } } },
        Messenger: { files: { 'msmsgs.exe': 1694208 } },
        'Movie Maker': { files: { 'moviemk.exe': 3558912 } },
        'MSN Gaming Zone': { folders: { Windows: { files: { 'bckgzm.exe': 42577, 'shvlzm.exe': 42573 } } } },
        'Outlook Express': { files: { 'msimn.exe': 60416, 'wab.exe': 46080 } },
        'Windows Media Player': { files: { 'mplayer2.exe': 4639, 'wmplayer.exe': 73728 } },
        'Windows NT': { folders: { Accessoires: { files: { 'wordpad.exe': 218112 } }, Pinball: { files: { 'pinball.exe': 284160 } } } },
      },
    },
    WINDOWS: {
      folders: {
        Fonts: { files: { 'arial.ttf': 367112, 'comic.ttf': 126364, 'tahoma.ttf': 383140, 'times.ttf': 409280 } },
        Media: { files: MEDIA_FILES },
        repair: { files: REGISTRY_FILES },
        Resources: { folders: { Themes: { folders: THEME_FOLDERS } } },
        system32: { folders: { config: { files: REGISTRY_FILES }, drivers: { folders: { etc: { files: DRIVER_FILES } }, files: deviceFiles(false) }, oobe: { files: { 'msoobe.exe': 29184 } }, Restore: { files: { 'rstrui.exe': 384512 } } }, files: { ...deviceFiles(true), ...SYSTEM32, ...PROGRAMS, 'uxtheme.dll': 219648 } },
      },
      files: { 'explorer.exe': 1036288, 'regedit.exe': 153600 },
    },
  },
};

const CONTENTS: Record<string, string> = {
  hosts: HOSTS,
  ...Object.fromEntries(SIGNED_STYLES.map((style) => [style.file, styleContent(style)])),
  ...Object.fromEntries(Object.entries(SYSTEM_SOUNDS).map(([name, [sound]]) => [name, `builtin:${sound}`])),
};

const systemFile = (name: string, size: number, now: number): FsNode => {
  const file = createFileNode(name, CONTENTS[name] ?? '', now);
  return name === 'hosts' ? file : { ...file, size };
};

const complete = (folder: FsFolderNode, spec: FolderSpec, now: number): void => {
  for (const [name, inner] of Object.entries(spec.folders ?? {})) {
    let child = findChild(folder, name);
    if (!child) {
      child = createFolderNode(name, now);
      folder.children.push(child);
    }
    if (child.type === 'folder') complete(child, inner, now);
  }
  for (const [name, size] of Object.entries(spec.files ?? {})) {
    if (!findChild(folder, name)) folder.children.push(systemFile(name, size, now));
  }
};

/**
 * Remet dans l'arbre (modifié sur place) les fichiers de Windows absents : à
 * l'installation, à la réparation, ou quand le site en apporte de nouveaux.
 */
export const restoreSystemFiles = (root: FsFolderNode, now: number): void => {
  complete(root, SYSTEM_TREE, now);
  for (const [name, size] of Object.entries(BOOT_FILES)) {
    if (!findChild(root, name)) root.children.push({ ...systemFile(name, size, now), hidden: true, readOnly: true });
  }
  if (!findChild(root, 'boot.ini')) root.children.push({ ...createFileNode('boot.ini', BOOT_INI, now), hidden: true });
};

/** Images de « Échantillons d'images », le nom de leur papier peint pour contenu. */
const SAMPLE_PICTURES = { 'Collines.jpg': 'blue-hills', 'Coucher de soleil.jpg': 'sunset', 'Hiver.jpg': 'winter', 'Nénuphars.jpg': 'water-lilies' };

/** « Échantillons de musique », la partition pour contenu (voir `sound/score.ts`). */
const SAMPLE_MUSIC = {
  'Autoroute 2001.mid': 'highway',
  'Colline verte.mid': 'hill',
  'Gymnopédie n° 1 (Satie).mid': 'gymnopedie',
  'Lettre à Élise (Beethoven).mid': 'elise',
};

/** Favoris d'Internet Explorer ; les sites sont dans `apps/InternetExplorer/pages`. */
const SAMPLE_FAVORITES = {
  'Astuces XP.url': 'http://www.astuces-xp.pc/',
  'Bidouille PC - Forum.url': 'http://www.bidouille.pc/',
  'La page perso de Kévin.url': 'http://membres.toile2000.pc/kevin/',
  'Télécharge.pc.url': 'http://www.telecharge.pc/',
  'Toile 2000.url': 'http://www.toile2000.pc/',
};

const findFolder = (root: FsFolderNode, names: string[]): FsFolderNode | undefined =>
  names.reduce<FsFolderNode | undefined>((folder, name) => {
    const child = folder && findChild(folder, name);
    return child?.type === 'folder' ? child : undefined;
  }, root);

const addSamples = (root: FsFolderNode, folderName: string, samples: Record<string, string>, size: number, now: number): void => {
  const folder = findFolder(root, ['Mes documents', folderName]);
  if (!folder) return;
  for (const [name, content] of Object.entries(samples)) {
    if (!findChild(folder, name)) folder.children.push({ ...createFileNode(name, `builtin:${content}`, now), size });
  }
};

/** Ajoutés une seule fois : supprimés, les exemples ne reviennent pas. */
export const addSampleMusic = (root: FsFolderNode, now: number): void =>
  addSamples(root, 'Ma musique', SAMPLE_MUSIC, 18432, now);

export const addSampleFavorites = (root: FsFolderNode, now: number): void => {
  const folder = findFolder(root, ['Documents and Settings', 'Utilisateur', 'Favoris']);
  if (!folder) return;
  for (const [name, url] of Object.entries(SAMPLE_FAVORITES)) {
    if (!findChild(folder, name)) folder.children.push(createFileNode(name, `[InternetShortcut]\r\nURL=${url}\r\n`, now));
  }
};

/** Le dossier « Documents partagés », ouvert au réseau comme après l'Assistant Configuration du réseau. */
export const shareDocuments = (root: FsFolderNode, now: number, machine: MachineId): void => {
  const folder = findFolder(root, ['Documents and Settings', 'All Users']);
  if (!folder) return;
  folder.share = { name: 'SharedDocs', isWritable: true };
  for (const name of ['Images partagées', 'Musique partagée']) if (!findChild(folder, name)) folder.children.push(createFolderNode(name, now));
  if (machine === 'salon' && !findChild(folder, 'Courses.txt')) folder.children.push(createFileNode('Courses.txt', SHOPPING_LIST, now));
};

const SHOPPING_LIST = [
  'pain',
  'lait (2)',
  'cartouche noire pour l\'imprimante',
  'piles LR6 pour la souris',
  '',
  '(complétez la liste ici, tout le monde y a accès)',
].join('\r\n');

/** Contenus des premières versions du site, dessinés ou composés avant d'avoir les originaux. */
const FORMER_SAMPLES: Record<string, string> = { 'Crépuscule.jpg': 'dusk', 'Lagon.jpg': 'lagoon', 'Nuit étoilée.jpg': 'night' };
const FORMER_SOUNDS = [
  'Arrêt critique de Windows XP.wav',
  'Corbeille de Windows XP.wav',
  'Démarrage de Windows XP.wav',
  'Exclamation de Windows XP.wav',
  'Fermeture de session Windows XP.wav',
  'Info-bulle de Windows XP.wav',
  'Navigation dans Windows.wav',
];

/** Retire les anciens exemples restés à leur place et intacts ; `true` s'il y avait encore des images. */
export const removeFormerSamples = (root: FsFolderNode): boolean => {
  const pictures = findFolder(root, ['Mes documents', 'Mes images']);
  const media = findFolder(root, ['WINDOWS', 'Media']);
  const before = pictures?.children.length ?? 0;
  if (pictures) pictures.children = pictures.children.filter((node) => node.type === 'folder' || node.content !== `builtin:${FORMER_SAMPLES[node.name]}`);
  if (media) media.children = media.children.filter(({ name }) => !FORMER_SOUNDS.includes(name));
  return (pictures?.children.length ?? 0) < before;
};

export const addSamplePictures = (root: FsFolderNode, now: number): void =>
  addSamples(root, 'Mes images', SAMPLE_PICTURES, 71189, now);
