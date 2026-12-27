/**
 * Arborescence initiale plausible, amorcée au premier lancement.
 *
 * On reste sobre et crédible : les dossiers emblématiques de Windows XP
 * (Documents and Settings, Mes documents, Program Files, WINDOWS) et quelques
 * fichiers d'exemple. La Corbeille n'est PAS un dossier navigable ici : elle est
 * modélisée par la liste `trash` du store (le modèle authentique de la Recycle
 * Bin), initialement vide.
 */
import { currentMachine, MachineId } from '../network/machine';
import { createFileNode, createFolderNode } from './tree';
import { FsFolderNode, FsNode } from './types';

const WELCOME_CONTENT = [
  'Bienvenue sur votre PC du milieu des années 2000 !',
  '',
  'Ce fichier est stocké dans le système de fichiers virtuel de la simulation.',
  'Vous pouvez le lire, le modifier, le déplacer vers la Corbeille, puis le',
  'restaurer : tout est persisté dans votre navigateur.',
  '',
  'Bonne exploration.',
].join('\r\n');

const README_CONTENT = [
  'mid-2000-pc',
  '===========',
  '',
  "Ceci est une reconstitution nostalgique d'un PC sous Windows XP,",
  'exécutée entièrement dans le navigateur.',
].join('\r\n');

/** Laissé sur le Bureau de SALON : ce que les deux ordinateurs peuvent se faire. */
const SALON_NOTE = [
  'SALON et PC-2005 sont sur le même réseau.',
  '',
  'Le programme « Ordinateurs de la maison », sur le Bureau, ouvre chacun',
  'dans son onglet.',
  '',
  'Depuis PC-2005, dans le menu Démarrer, Exécuter :',
  '',
  '  net send SALON "à table"',
  '      affiche le message sur cet écran',
  '',
  '  shutdown -s -m \\\\SALON -t 60',
  '      éteint SALON dans une minute',
  '      (shutdown -a -m \\\\SALON pour annuler)',
  '',
  '  mstsc',
  '      ouvre ce Bureau dans une fenêtre, avec ses programmes',
  '',
  '  \\\\SALON',
  '      montre les dossiers partagés de cet ordinateur',
  '',
  '  winchat',
  '      appelle cet ordinateur et bavarde avec lui, lettre par lettre',
  '',
  "PC-2005 a l'Édition familiale : on ne peut ni l'éteindre d'ici, ni s'y",
  'connecter. Pour lui envoyer des messages, il faut y activer le service',
  '« Affichage des messages » (services.msc).',
].join('\r\n');

const WIN_INI_CONTENT = [
  '[fonts]',
  '[extensions]',
  '[mci extensions]',
  '[files]',
].join('\r\n');

/** Petit helper local : fabrique un dossier déjà pourvu de ses enfants. */
const folderWith = (name: string, now: number, children: FsNode[]): FsFolderNode => {
  const node = createFolderNode(name, now);
  node.children = children;
  return node;
};

/** Construit une arborescence neuve pour le lecteur `C:`. */
export const createInitialRoot = (now: number, machine: MachineId = currentMachine()): FsFolderNode => {
  const root = createFolderNode('C:', now);
  root.children = [
    folderWith('Documents and Settings', now, [
      folderWith('Utilisateur', now, [
        folderWith('Bureau', now, machine === 'salon' ? [createFileNode('SALON et PC-2005.txt', SALON_NOTE, now)] : []),
        createFolderNode('Favoris', now),
        createFolderNode('Mes documents', now),
      ]),
      createFolderNode('All Users', now),
    ]),
    folderWith('Mes documents', now, [
      createFolderNode('Mes images', now),
      createFolderNode('Ma musique', now),
      createFileNode('Bienvenue.txt', WELCOME_CONTENT, now),
    ]),
    folderWith('Program Files', now, [
      createFolderNode('Fichiers communs', now),
      createFolderNode('Accessoires', now),
    ]),
    folderWith('WINDOWS', now, [
      createFolderNode('system32', now),
      createFolderNode('Temp', now),
      createFileNode('win.ini', WIN_INI_CONTENT, now),
    ]),
    createFileNode('Lisez-moi.txt', README_CONTENT, now),
  ];
  return root;
};
