/** Programmes écrits avec la simulation : ils touchent au Bureau, ce qu'un `.exe` WebAssembly ne peut pas faire. */
import type { Bilingual } from '@/apps/Programs/exe/format';

/** Ce que le lanceur prête à un programme. */
export interface NativeHost {
  pid: string;
  /** Son fichier sur le disque. */
  path: string;
  name: string;
  /** Image de son icône. */
  icon: string;
  /** Met fin au programme. */
  quit: () => void;
  /** Le spectacle commence : la minute d'essai repart de là, pas de la boîte de réglages. */
  begins: () => void;
}

/** Un programme en marche. */
export interface NativeControl {
  /** Arrête tout et rend le Bureau comme il était. */
  stop: () => void;
  /** Relancé alors qu'il tourne déjà. */
  show?: () => void;
}

export interface NativeProgram {
  start: (host: NativeHost) => NativeControl;
  /** Vit sur le Bureau, sans fenêtre principale à fermer. */
  staysInTray?: boolean;
  /** La minute d'essai se compte dans ce qu'il installe, pas ici. */
  isUnlimited?: boolean;
}

/** Ce qu'il faut pour fabriquer son fichier à télécharger ; un module `setup.ts` par programme. */
export interface NativeSetup {
  name: Bilingual;
  publisher: string;
  description: Bilingual;
  /** Nom du fichier une fois installé. */
  exe: string;
  /** Absente : pas d'installation, le fichier téléchargé est le programme. */
  setup?: { folder: string; licence: Bilingual; readme: Bilingual };
}
