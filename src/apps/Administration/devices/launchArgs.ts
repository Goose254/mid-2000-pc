/** Assistants de `newdev.dll` : le périphérique dont on cherche un pilote. */
export interface UpdateDriverLaunchArgs {
  device: string;
  /** Matériel que Windows vient de trouver sans savoir le faire marcher. */
  isNew?: boolean;
}
