/**
 * Erreurs explicites du système de fichiers.
 *
 * On s'inspire des codes POSIX afin que les couches supérieures (Explorateur,
 * Bloc-notes…) puissent réagir précisément (chemin inexistant, collision de
 * nom, etc.) plutôt que de deviner à partir d'un message.
 */
export type FsErrorCode =
  | 'ENOENT' // chemin inexistant
  | 'EEXIST' // collision de nom
  | 'ENOTDIR' // le nœud n'est pas un dossier
  | 'EISDIR' // le nœud est un dossier (opération fichier attendue)
  | 'EINVAL' // chemin ou nom invalide
  | 'EPERM' // opération interdite
  | 'EREADONLY' // fichier en lecture seule
  | 'ENOTREADY' // lecteur vide
  | 'EUNFORMATTED' // disque jamais formaté
  | 'EREADONLYDISK' // CD : rien ne s'y change
  | 'ENOSPC' // plus de place sur le disque
  | 'EACCES' // dossier partagé en lecture seule
  | 'EBUSY' // programme en cours d'exécution
  | 'ENETPATH'; // l'autre ordinateur ne répond pas

/** Erreur porteuse d'un code et, si pertinent, du chemin fautif. */
export class FsError extends Error {
  readonly code: FsErrorCode;
  readonly path?: string;

  constructor(code: FsErrorCode, message: string, path?: string) {
    super(message);
    this.name = 'FsError';
    this.code = code;
    this.path = path;
    // Rétablit la chaîne de prototype (nécessaire quand on étend Error en TS).
    Object.setPrototypeOf(this, FsError.prototype);
  }
}
