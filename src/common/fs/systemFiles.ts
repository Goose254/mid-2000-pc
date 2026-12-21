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
  'appwiz.cpl': 549888,
  'calc.exe': 115200,
  'cmd.exe': 402944,
  'control.exe': 8192,
  'desk.cpl': 135168,
  'hal.dll': 134400,
  'intl.cpl': 129536,
  'kernel32.dll': 989696,
  'mmsys.cpl': 618496,
  'mspaint.exe': 343040,
  'notepad.exe': 70656,
  'ntoskrnl.exe': 2188928,
  'nusrmgr.cpl': 257024,
  'shell32.dll': 8461312,
  'shimgvw.dll': 1085440,
  'sol.exe': 56832,
  'sysdm.cpl': 300544,
  'taskmgr.exe': 139264,
  'timedate.cpl': 94208,
  'user32.dll': 578560,
  'winmine.exe': 119808,
};

const DRIVER_FILES = { hosts: 734, services: 7116 };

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
    'Program Files': {
      folders: {
        'Internet Explorer': { files: { 'iexplore.exe': 93184 } },
        'Windows Media Player': { files: { 'wmplayer.exe': 73728 } },
        'Windows NT': { folders: { Accessoires: { files: { 'wordpad.exe': 218112 } } } },
      },
    },
    WINDOWS: {
      folders: {
        Fonts: { files: { 'arial.ttf': 367112, 'comic.ttf': 126364, 'tahoma.ttf': 383140, 'times.ttf': 409280 } },
        Media: {},
        system32: { folders: { drivers: { folders: { etc: { files: DRIVER_FILES } } } }, files: SYSTEM32 },
      },
      files: { 'explorer.exe': 1036288, 'regedit.exe': 153600 },
    },
  },
};

const CONTENTS: Record<string, string> = { hosts: HOSTS };

const systemFile = (name: string, size: number, now: number): FsNode => {
  const file = createFileNode(name, CONTENTS[name] ?? '', now);
  return CONTENTS[name] ? file : { ...file, size };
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

/** Ajoute une seule fois les exemples de Mes images : supprimés, ils ne reviennent pas. */
export const addSamplePictures = (root: FsFolderNode, now: number): void => {
  const documents = findChild(root, 'Mes documents');
  const pictures = documents?.type === 'folder' ? findChild(documents, 'Mes images') : undefined;
  if (pictures?.type !== 'folder') return;
  for (const [name, wallpaper] of Object.entries(SAMPLE_PICTURES)) {
    if (!findChild(pictures, name)) {
      pictures.children.push({ ...createFileNode(name, `builtin:${wallpaper}`, now), size: 71189 });
    }
  }
};
