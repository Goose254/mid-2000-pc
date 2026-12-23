export interface ExtractLaunchArgs {
  /** Dossier compressé à extraire. */
  path: string;
}

export interface ShortcutLaunchArgs {
  /** Dossier qui reçoit le raccourci ; le Bureau par défaut. */
  dir?: string;
}
