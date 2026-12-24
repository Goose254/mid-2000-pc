/**
 * Emplacements de l'Explorateur : types et constantes, sans aucune dépendance.
 *
 * Ce module est volontairement minuscule : le registre des applications
 * (`src/apps/registry.ts`) s'en sert pour décrire les raccourcis du bureau et
 * du menu Démarrer (« Mes documents », « Corbeille »...) sans charger le reste
 * de l'Explorateur. Tout le reste du modèle vit dans `model.ts`, qui réexporte
 * ces définitions.
 */

export interface SearchQuery {
  /** Morceau du nom, ou motif avec `*` et `?`. */
  name: string;
  /** Texte contenu dans le fichier. */
  text: string;
  /** Dossier fouillé, sous-dossiers compris. */
  folder: string;
  modified: 'any' | 'week' | 'month' | 'year';
  /** Familles de fichiers ; toutes si absent. */
  kinds?: ('pictures' | 'music' | 'documents')[];
}

export type SystemPlace = 'network' | 'networkPlaces' | 'workgroup' | 'printers' | 'fonts' | 'administrative';

/** Un emplacement navigable de l'Explorateur. */
export type Location =
  | { kind: 'computer' } // « Poste de travail » (racine virtuelle : les lecteurs)
  | { kind: 'folder'; path: string } // un dossier réel du lecteur C:
  | { kind: 'trash' } // la Corbeille (liste `trash` du store FS)
  | { kind: 'control'; category?: string } // le Panneau de configuration, ou l'une de ses catégories
  | { kind: 'system'; place: SystemPlace } // un dossier de Windows sans fichiers (Connexions réseau, Polices...)
  | { kind: 'host'; name: string } // un ordinateur du groupe de travail et ce qu'il partage
  | { kind: 'search'; query?: SearchQuery; folder?: string }; // une recherche faite, ou à faire (dans `folder`)

export const COMPUTER: Location = { kind: 'computer' };
export const TRASH: Location = { kind: 'trash' };
export const CONTROL_PANEL: Location = { kind: 'control' };
export const NETWORK_PLACES: Location = { kind: 'system', place: 'networkPlaces' };
/** « Voir les ordinateurs du groupe de travail ». */
export const WORKGROUP: Location = { kind: 'system', place: 'workgroup' };
export const PRINTERS: Location = { kind: 'system', place: 'printers' };

/** Chemins spéciaux reconnus (icônes + libellés dédiés). */
export const SPECIAL_PATHS = {
  myDocuments: 'C:\\Mes documents',
  myPictures: 'C:\\Mes documents\\Mes images',
  myMusic: 'C:\\Mes documents\\Ma musique',
  desktop: 'C:\\Documents and Settings\\Utilisateur\\Bureau',
  favoris: 'C:\\Documents and Settings\\Utilisateur\\Favoris',
  startup: 'C:\\Documents and Settings\\Utilisateur\\Menu Démarrer\\Programmes\\Démarrage',
  sharedDocuments: 'C:\\Documents and Settings\\All Users',
} as const;

/** Arguments de lancement de l'Explorateur (`explorer.exe`). */
export interface ExplorerLaunchArgs {
  /** Emplacement affiché à l'ouverture ; « Poste de travail » par défaut. */
  location?: Location;
  /** Ouvre le volet « Dossiers » (commande « Explorer »). */
  showTree?: boolean;
}
