/**
 * Fichiers de Windows : les programmes de la simulation et quelques fichiers
 * que l'on s'attend à trouver dans `C:\WINDOWS`. Comme la « protection des
 * fichiers Windows », le chargement du disque remet ceux qui manquent, ce qui
 * complète aussi les disques créés par une version plus ancienne du site.
 */
import { createFileNode, createFolderNode, findChild } from './tree';
import { FsFolderNode, FsNode } from './types';

/** Taille vraisemblable de chaque fichier, en octets : leur contenu n'est pas reproduit. */
const SYSTEM32 = {
  'access.cpl': 68608,
  'appwiz.cpl': 549888,
  'calc.exe': 115200,
  'charmap.exe': 80384,
  'checkers.exe': 80896,
  'cleanmgr.exe': 143360,
  'cmd.exe': 402944,
  'compmgmt.msc': 38509,
  'control.exe': 8192,
  'desk.cpl': 135168,
  'devmgmt.msc': 33464,
  'dfrg.msc': 41397,
  'eventvwr.msc': 56978,
  'firewall.cpl': 80384,
  'freecell.exe': 55296,
  'hal.dll': 134400,
  'inetcpl.cpl': 358400,
  'intl.cpl': 129536,
  'joy.cpl': 68608,
  'kernel32.dll': 989696,
  'main.cpl': 187904,
  'mmsys.cpl': 618496,
  'mshearts.exe': 126976,
  'mspaint.exe': 343040,
  'narrator.exe': 53760,
  'notepad.exe': 70656,
  'ntoskrnl.exe': 2188928,
  'nusrmgr.cpl': 257024,
  'osk.exe': 215552,
  'powercfg.cpl': 114688,
  'reversi.exe': 64000,
  'services.msc': 33464,
  'shell32.dll': 8461312,
  'shimgvw.dll': 1085440,
  'sndrec32.exe': 138752,
  'sndvol32.exe': 146432,
  'sol.exe': 56832,
  'spider.exe': 526336,
  'sysdm.cpl': 300544,
  'taskmgr.exe': 139264,
  'timedate.cpl': 94208,
  'user32.dll': 578560,
  'winmine.exe': 119808,
  'winver.exe': 5632,
  'wscui.cpl': 148480,
  'wuaucpl.cpl': 162304,
};

const DRIVER_FILES = { hosts: 734, services: 7116 };

/** Sons de `C:\WINDOWS\Media` et leur nom dans `playSound`. */
const SYSTEM_SOUNDS = {
  'Arrêt critique de Windows XP.wav': 'error',
  'Corbeille de Windows XP.wav': 'recycle',
  'Démarrage de Windows XP.wav': 'startup',
  'ding.wav': 'ding',
  'Exclamation de Windows XP.wav': 'exclamation',
  'Fermeture de session Windows XP.wav': 'logoff',
  'Info-bulle de Windows XP.wav': 'balloon',
  'Navigation dans Windows.wav': 'navigate',
};
const MEDIA_FILES = Object.fromEntries(Object.keys(SYSTEM_SOUNDS).map((name, index) => [name, 25600 + index * 21170]));

const HOSTS = [
  '# Copyright (c) 1993-1999 Microsoft Corp.',
  '#',
  '# Correspondances entre adresses IP et noms d\'hôtes.',
  '',
  '127.0.0.1       localhost',
].join('\r\n');

const BOOT_INI = [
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

const SYSTEM_TREE: FolderSpec = {
  folders: {
    'Documents and Settings': {
      folders: { Utilisateur: { folders: { 'Menu Démarrer': { folders: { Programmes: { folders: { Démarrage: {} } } } } } } },
    },
    'Program Files': {
      folders: {
        'Internet Explorer': { files: { 'iexplore.exe': 93184 } },
        Messenger: { files: { 'msmsgs.exe': 1694208 } },
        'Movie Maker': { files: { 'moviemk.exe': 3558912 } },
        'Outlook Express': { files: { 'msimn.exe': 60416, 'wab.exe': 46080 } },
        'Windows Media Player': { files: { 'mplayer2.exe': 4639, 'wmplayer.exe': 73728 } },
        'Windows NT': { folders: { Accessoires: { files: { 'wordpad.exe': 218112 } } } },
      },
    },
    WINDOWS: {
      folders: {
        Fonts: { files: { 'arial.ttf': 367112, 'comic.ttf': 126364, 'tahoma.ttf': 383140, 'times.ttf': 409280 } },
        Media: { files: MEDIA_FILES },
        system32: { folders: { drivers: { folders: { etc: { files: DRIVER_FILES } } } }, files: SYSTEM32 },
      },
      files: { 'explorer.exe': 1036288, 'regedit.exe': 153600 },
    },
  },
};

const CONTENTS: Record<string, string> = {
  hosts: HOSTS,
  ...Object.fromEntries(Object.entries(SYSTEM_SOUNDS).map(([name, sound]) => [name, `builtin:${sound}`])),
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

/** Remet dans l'arbre (modifié sur place) les fichiers de Windows absents. */
export const restoreSystemFiles = (root: FsFolderNode, now: number): void => {
  complete(root, SYSTEM_TREE, now);
  if (!findChild(root, 'boot.ini')) root.children.push({ ...createFileNode('boot.ini', BOOT_INI, now), hidden: true });
};

/** Images de « Échantillons d'images », le nom de leur papier peint pour contenu. */
const SAMPLE_PICTURES = { 'Crépuscule.jpg': 'dusk', 'Lagon.jpg': 'lagoon', 'Nuit étoilée.jpg': 'night' };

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

export const addSamplePictures = (root: FsFolderNode, now: number): void =>
  addSamples(root, 'Mes images', SAMPLE_PICTURES, 71189, now);
