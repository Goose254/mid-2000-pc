/**
 * Types du système de fichiers virtuel.
 *
 * Représentation retenue : un ARBRE IMBRIQUÉ (chaque dossier contient la liste
 * de ses enfants). Ce choix est motivé par les opérations structurantes du FS :
 *  - `move` / `rename` d'un dossier = simple détachement / rattachement de
 *    sous-arbre, sans re-clé de tous les descendants (ce qu'imposerait une table
 *    plate chemin→nœud) ;
 *  - `readDir` = lecture directe des enfants du nœud, sans balayage global ;
 *  - sérialisation JSON naturelle (l'arbre est déjà un objet imbriqué), donc une
 *    persistance localStorage triviale.
 */

import type { NetworkLetter } from './paths';

/** Nature d'un nœud du système de fichiers. */
export type FsNodeType = 'file' | 'folder';

/** Attributs modifiables dans « Propriétés » ; absents, ils valent faux. */
export interface FsAttributes {
  /** Le contenu ne peut pas être réécrit. */
  readOnly?: boolean;
  /** Absent des listes, sauf si l'utilisateur affiche les fichiers cachés. */
  hidden?: boolean;
  /** À la racine d'un CD inscriptible : copié, mais pas encore gravé. */
  pending?: boolean;
  /** Téléchargé : Windows demande confirmation avant de l'exécuter. */
  fromInternet?: boolean;
}

/** Modèles de dossier : ce que montre le volet des tâches, et l'affichage de départ. */
export type FolderTemplate = 'documents' | 'pictures' | 'photoAlbum' | 'music' | 'musicArtist' | 'musicAlbum' | 'videos';

/** Apparence choisie pour un dossier. */
export interface FolderLook {
  template?: FolderTemplate;
  /** Image des miniatures : chemin d'un fichier du disque. */
  picture?: string;
  /** Icône, prise dans la liste de « Changer d'icône ». */
  icon?: string;
}

export type MediumKind = 'floppy' | 'system' | 'drivers' | 'audio' | 'cdr' | 'cdrw' | 'usb';

/** Disquette, CD ou clé USB, dans son lecteur ou dans la boîte. */
export interface FsMedium {
  id: string;
  kind: MediumKind;
  isInserted: boolean;
  /** Octets. */
  capacity: number;
  /** Son contenu ; `null` tant qu'elle n'a jamais été formatée. */
  root: FsFolderNode | null;
}

/** Nœud fichier : porte le contenu et une taille dérivée (octets). */
export interface FsFileNode extends FsAttributes {
  id: string;
  name: string;
  type: 'file';
  /** Contenu texte (Bloc-notes, WordPad…). */
  content: string;
  /**
   * Réservé aux contenus non-texte (image Paint…) sous forme de data URL
   * base64. Optionnel : la plupart des fichiers sont de simples textes.
   */
  dataUrl?: string;
  /** Type MIME optionnel associé au contenu binaire. */
  mimeType?: string;
  /** Taille en octets, DÉRIVÉE du contenu (jamais saisie à la main). */
  size: number;
  /** Timestamps (millisecondes epoch). */
  createdAt: number;
  modifiedAt: number;
}

/** Partage d'un dossier sur le réseau. */
export interface FolderShare {
  name: string;
  /** « Autoriser les utilisateurs réseau à modifier mes fichiers ». */
  isWritable: boolean;
}

/** Nœud dossier : contient ses enfants. */
export interface FsFolderNode extends FsAttributes {
  /** Nom de volume, à la racine d'un disque. */
  label?: string;
  /** À la racine de `C:` seulement ; absent, le disque est en NTFS. `none` : ni partition, ni formatage. */
  fileSystem?: 'FAT32' | 'none';
  /** Taille de la partition `C:`, en octets ; absente, tout le disque. */
  capacity?: number;
  /** Onglet « Personnaliser » des propriétés. */
  look?: FolderLook;
  /** Onglet « Partage ». */
  share?: FolderShare;
  id: string;
  name: string;
  type: 'folder';
  createdAt: number;
  modifiedAt: number;
  /** Enfants (fichiers et sous-dossiers) de ce dossier. */
  children: FsNode[];
}

/** Union discriminée d'un nœud du système de fichiers. */
export type FsNode = FsFileNode | FsFolderNode;

/** Entrée renvoyée par `readDir` (vue « plate » d'un enfant). */
export interface FsDirEntry {
  name: string;
  type: FsNodeType;
  size: number;
  createdAt: number;
  modifiedAt: number;
  readOnly: boolean;
  hidden: boolean;
  pending?: boolean;
  /** Dossier partagé sur le réseau. */
  isShared?: boolean;
  /** Chemin absolu normalisé de l'entrée. */
  path: string;
}

/** Métadonnées renvoyées par `stat`. */
export interface FsStat {
  name: string;
  type: FsNodeType;
  size: number;
  createdAt: number;
  modifiedAt: number;
  readOnly: boolean;
  hidden: boolean;
  pending?: boolean;
  /** Dossier partagé sur le réseau. */
  isShared?: boolean;
  /** Chemin absolu normalisé du nœud. */
  path: string;
}

/** Élément de la Corbeille (Recycle Bin). */
export interface TrashItem {
  /** Identifiant stable de l'élément corbeille (distinct de l'id du nœud). */
  id: string;
  /** Sous-arbre supprimé, conservé intact pour la restauration. */
  node: FsNode;
  /** Chemin d'origine complet (dossier parent + nom). */
  originalPath: string;
  /** Chemin du dossier parent d'origine. */
  originalParent: string;
  /** Date de mise en corbeille (millisecondes epoch). */
  deletedAt: number;
}

/** Ce que cet ordinateur voit de l'autre ; jamais enregistré avec son disque. */
export interface NetworkDisk {
  /** Nom et adresse de cet ordinateur, puis de l'autre. */
  selfNames: string[];
  names: string[];
  /** Reflet des dossiers partagés de l'autre ; vide s'il ne répond pas. */
  shares: FsFolderNode[];
  /** Lecteurs réseau : la lettre, et le dossier partagé qu'elle désigne. */
  drives: Partial<Record<NetworkLetter, string>>;
}

/** Forme persistée dans le localStorage. */
export interface PersistedFs {
  root: FsFolderNode;
  trash: TrashItem[];
  /** La boîte de disques ; absente des disques enregistrés avant elle. */
  media?: FsMedium[];
  /** Version du contenu fourni (voir `upgradeFs`) ; absente avant la 2. */
  version?: number;
}
